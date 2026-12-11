// Einnota prufuslóð til að staðfesta að Sentry nái netþjónsvillum — má eyða
// hvenær sem er án afleiðinga.
export async function GET() {
  throw new Error("Sentry prufuvilla — netþjónn (má hunsa í Sentry)");
}
