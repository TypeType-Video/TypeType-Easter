const query = new URLSearchParams(location.search);

export const NEARLY = query.has("presque") ? query.get("finale") : null;
export const START_ACT = Number(query.get("acte") ?? 0);
