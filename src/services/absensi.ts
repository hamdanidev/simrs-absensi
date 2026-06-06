import { APP_CONFIG } from "../config/appConfig";
import { GET_ABSENSI_BYNIK, GET_JADWAL_BY_TANGGAL_AND_NIK } from "../constants/api";
import { CheckIdentityResponse, FetchDataResponse, JadwalData, PegawaiData } from "../types/hospital";

export async function checkIndentity(nip: string): Promise<CheckIdentityResponse> {
  let rtn: CheckIdentityResponse = {
    success: false,
    error: '',
    data: null
  };

  const apiPath = `${APP_CONFIG.BASE_URL}/${GET_ABSENSI_BYNIK}`;
  const response = await fetch(`${apiPath}/${nip}`);

  const getBiodata = await response.json();

  if (getBiodata && getBiodata.error) {
    rtn.error = getBiodata.error;
    return rtn;
  }

  rtn.success = true;
  rtn.data = getBiodata as PegawaiData; // Casting data ke interface

  return rtn;
}

export async function getBiodataDanJadwal(nikNumber: string): Promise<FetchDataResponse> {
  let rtn: FetchDataResponse = {
    success: false,
    error: '',
    biodata: null,
    jadwals: []
  };

  try {
    const biodataUrl = `${APP_CONFIG.BASE_URL}/${GET_ABSENSI_BYNIK}/${nikNumber}`;
    const jadwalUrl = `${APP_CONFIG.BASE_URL}/${GET_JADWAL_BY_TANGGAL_AND_NIK}/${nikNumber}`;

    const [biodataRes, jadwalRes] = await Promise.all([
      fetch(biodataUrl),
      fetch(jadwalUrl)
    ]);

    if (!biodataRes.ok || !jadwalRes.ok) {
      throw new Error('Gagal mengambil data dari server');
    }

    const biodataJson = await biodataRes.json();
    const jadwalJson = await jadwalRes.json();

    if (biodataJson && biodataJson.error) {
      rtn.error = biodataJson.error;
      return rtn;
    }

    rtn.success = true;
    rtn.biodata = biodataJson as PegawaiData;

    // Logika ini sudah sesuai dengan struktur JSON Anda (membaca total_jadwal dan mengambil array di dalam properti "data")
    if (jadwalJson && jadwalJson.total_jadwal > 0) {
      rtn.jadwals = jadwalJson.data as JadwalData[];
    }

  } catch (error) {
    console.error('Error fetching biodata and jadwal:', error);
    rtn.error = 'Terjadi kesalahan jaringan atau server.';
  }

  return rtn;
}