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
export async function putOpBasic(apiPath : string, payloads : any, needAuth = false) {
  let baseUrl: string = APP_CONFIG.BASE_URL;
  const apiFullPath: string = baseUrl + '/' + apiPath;

  let statusCode = 0;
  let response = null;
  let errors = '';

  try {

    const req = await fetch(apiFullPath, {
      method: 'PUT',
      body: payloads
    });

    if (req.ok) {
      statusCode = req.status;
      response = await req.json();
    } else {
      if (req.status >= 400) {
        statusCode = req.status;
        const resp = await req.json();

        if (import.meta.env.DEV) {
          errors = resp.error;
        } else {
          errors = resp.error;
        }

      }
    }

    return { statusCode: statusCode, response: response, errors: errors };

  } catch (error) {
    return { statusCode: 500, response: response, errors: 'Error' };
  }
}

export const base64ToBlob = (base64: string) => {
  const byteString = atob(base64.split(',')[1]);
  const mimeString = base64.split(',')[0].split(':')[1].split(';')[0];
  const ab = new ArrayBuffer(byteString.length);
  const ia = new Uint8Array(ab);
  for (let i = 0; i < byteString.length; i++) {
    ia[i] = byteString.charCodeAt(i);
  }
  return new Blob([ab], { type: mimeString });
};