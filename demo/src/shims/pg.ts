/** The browser demo talks to an in-browser PostgreSQL directly; this stands in for the pg driver. */
class Pool {
  constructor() {
    throw new Error("pg is not available in the browser demo");
  }
}
export default { Pool };
export { Pool };
