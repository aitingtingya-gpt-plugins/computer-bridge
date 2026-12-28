import {DatabaseSync} from "node:sqlite";
import type {KeyStore, Store, ListOptions} from "../runtime";

interface Row {key: string; value: string; expires: number | null; metadata: string | null}

/** Authentication, routing and explicitly created chat history share one SQLite file. */
export class Database {
  readonly sql: DatabaseSync;
  private tail: Promise<unknown> = Promise.resolve();
  private sweep: NodeJS.Timeout;
  constructor(path: string) {
    this.sql = new DatabaseSync(path);
    this.sql.exec(`PRAGMA journal_mode=WAL;
      CREATE TABLE IF NOT EXISTS kv(namespace TEXT NOT NULL, key TEXT NOT NULL, value TEXT NOT NULL,
        expires INTEGER, metadata TEXT, PRIMARY KEY(namespace,key));
      CREATE INDEX IF NOT EXISTS kv_expiration ON kv(expires) WHERE expires IS NOT NULL;`);
    this.sweep = setInterval(() => {void this.run(() => this.sql.prepare(
      "DELETE FROM kv WHERE expires IS NOT NULL AND expires <= ?").run(Math.floor(Date.now()/1000)));}, 60_000);
    this.sweep.unref();
  }
  run<T>(work: () => T | Promise<T>): Promise<T> {
    const result = this.tail.then(work);
    this.tail = result.then(() => {}, () => {});
    return result;
  }
  read(namespace: string, key: string): Row | undefined {
    const row = this.sql.prepare("SELECT key,value,expires,metadata FROM kv WHERE namespace=? AND key=?").get(namespace,key) as Row | undefined;
    return row && (row.expires === null || row.expires > Date.now()/1000) ? row : undefined;
  }
  write(namespace: string, key: string, value: string, expires: number | null = null, metadata: unknown = null): void {
    this.sql.prepare("INSERT OR REPLACE INTO kv(namespace,key,value,expires,metadata) VALUES(?,?,?,?,?)")
      .run(namespace,key,value,expires,metadata === null ? null : JSON.stringify(metadata));
  }
  rows(namespace: string, prefix: string, cursor = "", limit = -1): Row[] {
    return this.sql.prepare(`SELECT key,value,expires,metadata FROM kv WHERE namespace=? AND key>=? AND key<?
      AND key>? AND (expires IS NULL OR expires>?) ORDER BY key LIMIT ?`)
      .all(namespace,prefix,prefix+"\uffff",cursor,Math.floor(Date.now()/1000),limit) as unknown as Row[];
  }
  page(namespace:string,options:ListOptions):Row[] {
    const {prefix,startAfter='',endBefore=prefix+'\uffff',limit=-1,reverse=false}=options;
    return this.sql.prepare(`SELECT key,value,expires,metadata FROM kv WHERE namespace=? AND key>=? AND key<?
      AND key>? AND key<? AND (expires IS NULL OR expires>?) ORDER BY key ${reverse?'DESC':'ASC'} LIMIT ?`)
      .all(namespace,prefix,prefix+'\uffff',startAfter,endBefore,Math.floor(Date.now()/1000),limit) as unknown as Row[];
  }
  async close(): Promise<void> {clearInterval(this.sweep);await this.tail;this.sql.close();}
}

class DirectStore implements KeyStore {
  constructor(protected db: Database, protected namespace: string) {}
  async get<T>(key: string): Promise<T | undefined> {
    const row = this.db.read(this.namespace,key);
    return row ? JSON.parse(row.value) as T : undefined;
  }
  async put<T>(key: string | Record<string,T>, value?: T): Promise<void> {
    const entries: [string,T | undefined][] = typeof key === "string" ? [[key,value]] : Object.entries(key);
    for (const [name,item] of entries) {
      this.db.write(this.namespace,name,JSON.stringify(item));
    }
  }
  async delete(key: string | string[]): Promise<number> {
    let removed = 0;
    for (const item of typeof key === "string" ? [key] : key) removed += Number(this.db.sql.prepare(
      "DELETE FROM kv WHERE namespace=? AND key=?").run(this.namespace,item).changes);
    return removed;
  }
  async list<T>(options:ListOptions): Promise<Map<string,T>> {
    return new Map(this.db.page(this.namespace,options).map(row => [row.key,JSON.parse(row.value) as T]));
  }
  async requestAlarm(time:number):Promise<boolean> {
    const current=await this.get<number>('runtime:alarm');
    if(current!==undefined&&current<=time)return false;
    await this.put('runtime:alarm',time);return true;
  }
}

export class SQLiteStore implements Store {
  private direct: DirectStore;
  private alarm?: NodeJS.Timeout;
  onAlarm: () => Promise<void> = async () => {};
  constructor(private db: Database) {this.direct = new DirectStore(db,"hub");}
  get<T>(key: string) {return this.db.run(() => this.direct.get<T>(key));}
  put<T>(key: string | Record<string,T>, value?: T) {return this.db.run(() => this.direct.put(key,value));}
  delete(key: string | string[]) {return this.db.run(() => this.direct.delete(key));}
  list<T>(options: ListOptions) {return this.db.run(() => this.direct.list<T>(options));}
  transaction<T>(body: (transaction: KeyStore) => Promise<T>): Promise<T> {
    return this.db.run(async () => {
      this.db.sql.exec("BEGIN IMMEDIATE");
      let result:T,alarm:number|undefined;
      try {result=await body(this.direct);alarm=await this.direct.get<number>('runtime:alarm');this.db.sql.exec("COMMIT");}
      catch (error) {if (this.db.sql.isTransaction) this.db.sql.exec("ROLLBACK");throw error;}
      if(alarm!==undefined)this.schedule(alarm);
      return result;
    });
  }
  async setAlarm(time: number): Promise<void> {
    await this.transaction(tx=>tx.requestAlarm!(time));
  }
  private schedule(time: number): void {
    clearTimeout(this.alarm);
    this.alarm = setTimeout(() => {void this.transaction(async tx=>{
      // Long Node timeouts overflow. Commit re-arms the remaining slice
      // without consuming a future deadline or firing a superseded wake.
      if(await tx.get<number>('runtime:alarm')!==time||time>Date.now())return false;
      await tx.delete('runtime:alarm');return true;
    }).then(due=>due?this.onAlarm():undefined).catch(console.error);},Math.min(2_147_483_647,Math.max(0,time-Date.now())));
    this.alarm.unref();
  }
  async restoreAlarm(): Promise<void> {const time = await this.get<number>("runtime:alarm");if (time) this.schedule(time);}
  close(): void {clearTimeout(this.alarm);}
}

/** The OAuth library's KV contract, backed by the same database in a separate namespace. */
export class OAuthKV {
  constructor(private db: Database) {}
  get(key: string, options?: {type?: string} | string): Promise<unknown> {
    return this.db.run(() => {
      const row = this.db.read("oauth",key);
      if (!row) return null;
      return (typeof options === "string" ? options : options?.type) === "json" ? JSON.parse(row.value) : row.value;
    });
  }
  put(key: string, value: string, options: {expiration?: number;expirationTtl?: number;metadata?: unknown} = {}): Promise<void> {
    return this.db.run(() => this.db.write("oauth",key,value,
      options.expiration ?? (options.expirationTtl ? Math.floor(Date.now()/1000)+options.expirationTtl : null),options.metadata ?? null));
  }
  delete(key: string): Promise<void> {
    return this.db.run(() => {this.db.sql.prepare("DELETE FROM kv WHERE namespace='oauth' AND key=?").run(key);});
  }
  list(options: {prefix?: string;cursor?: string;limit?: number} = {}) {
    return this.db.run(() => {
      const limit = options.limit ?? 1000;
      const rows = this.db.rows("oauth",options.prefix || "",options.cursor || "",limit+1);
      const page = rows.slice(0,limit);
      return {keys: page.map(row => ({name:row.key,...(row.expires === null ? {} : {expiration:row.expires}),
        ...(row.metadata === null ? {} : {metadata:JSON.parse(row.metadata)})})),
        list_complete: rows.length <= limit, cursor: rows.length > limit ? page[page.length-1].key : ""};
    });
  }
}
