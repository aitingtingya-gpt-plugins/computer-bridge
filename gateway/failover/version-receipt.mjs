// A committed receiver version is not an independently scanned content digest.
export function publishedCopies(result,ids){
  return result?.protocol==='version-1'&&Number.isSafeInteger(result.through)&&result.through>=0&&
    Array.isArray(result.targets)&&ids.length>0&&result.targets.length===ids.length&&
    ids.every(id=>result.targets.some(t=>t.id===id&&t.state==='published'&&t.cursor===result.through));
}
