import { APP_CONFIG } from "../config/appConfig";

export async function fetchBasicData<T = any>(apiPath: string): Promise<T | null> {
  let baseUrl: string = APP_CONFIG.BASE_URL;
  const apiFullPath: string = baseUrl + '/' + apiPath;

  try {
    const req: Response = await fetch(apiFullPath);
    
    // (Opsional) Validasi tambahan jika status HTTP bukan 200 OK
    if (!req.ok) {
      throw new Error(`HTTP error! status: ${req.status}`);
    }

    const resp: T = await req.json();
    return resp;

  } catch (error) {
    console.error('Error fetching basic data:', error);
    return null;
  }
}