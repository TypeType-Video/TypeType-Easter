type Area = "local" | "session";

function area(kind: Area): Storage {
  return kind === "local" ? localStorage : sessionStorage;
}

export function readStored(kind: Area, key: string): string | null {
  try {
    return area(kind).getItem(key);
  } catch (error) {
    console.warn(`${kind} storage refused, ${key} is not read`, error);
    return null;
  }
}

export function store(kind: Area, key: string, value: string): void {
  try {
    area(kind).setItem(key, value);
  } catch (error) {
    console.warn(`${kind} storage refused, ${key} is not kept`, error);
  }
}

export function unstore(kind: Area, key: string): void {
  try {
    area(kind).removeItem(key);
  } catch (error) {
    console.warn(`${kind} storage refused, ${key} is not cleared`, error);
  }
}
