export const MIGRATION_MODULES = ['accounts','devices','chat','remote'] as const;
export type MigrationModule = typeof MIGRATION_MODULES[number];
export type MigrationAdmission = {
  /** Trusted read of the coordinator's current opened modules and public progress. */
  read():Promise<{open:readonly MigrationModule[]; progress:unknown}>;
};

const rank = (module:MigrationModule) => MIGRATION_MODULES.indexOf(module);
export function migrationRequirements(module:MigrationModule):readonly MigrationModule[]{
  return MIGRATION_MODULES.slice(0,rank(module)+1);
}

const remoteChat = new Set([
  'approvals','approval-claim','approval-details','approval-decide','cua','device-access-save',
  'upload-from-device',
]);

export function controlMigrationModule(action:string, argument?:string):MigrationModule{
  if(['accounts-login','accounts-auth','accounts-list','accounts-create'].includes(action))return 'accounts';
  if(['pair','poll','list','approve'].includes(action))return 'devices';
  if(action.startsWith('chat-'))return argument && remoteChat.has(argument)?'remote':'chat';
  // Revocation, forced connection probing, device configuration, update jobs
  // and maintenance may have effects in more than one module.
  return 'remote';
}
export function toolMigrationModule(tool:string,args?:Record<string,unknown>):MigrationModule{
  if(tool==='computer.list'&&args?.chat_context===undefined)return 'devices';
  if(tool==='chat.attachment'&&args?.operation!=='info'&&args?.operation!=='read')return 'remote';
  if(tool.startsWith('chat.'))return 'chat';
  return 'remote';
}
