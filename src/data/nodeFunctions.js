// Functional identities are independent of the user-confirmed coordinates/routes.
// Effects remain unimplemented until their rules are supplied.
export const nodeFunctionTypes = {
  start: { name:'大红门起点', image:'大红门起点.webp' },
  mingEvent: { name:'大明风云格', image:'大明风云格.webp' },
  shuttle: { name:'摆渡车站', image:'摆渡车站.webp' },
  loudspeaker: { name:'村口大喇叭', image:'村口大喇叭.webp' },
  uphill: { name:'慢行上坡', image:'慢行上坡.webp' },
};
export const nodeFunctions = {
  M01: { kind:'start' },
  M02: { kind:'mingEvent' },
  M03: { kind:'uphill' },
  M04: { kind:'loudspeaker' },
  M05: { kind:'uphill' },
  M06: { kind:'shuttle' },
  M07: { kind:'mingEvent' },
  M09: { kind:'uphill' },
  M15: { kind:'loudspeaker' },
  M18: { kind:'shuttle' },
  M21: { kind:'loudspeaker' },
  M25: { kind:'mingEvent' },
};
export function getNodeFunction(id) {
  const entry=nodeFunctions[id];
  return entry ? {...nodeFunctionTypes[entry.kind],...entry,nodeId:id,effectStatus:'pending'} : null;
}
