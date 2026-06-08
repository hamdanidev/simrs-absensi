export interface HospitalConfig {
  rs_code: string;
  rs_bpjs_code: string;
  nama: string;
  alamat: string;
  no_telp: string;
  no_fax: string;
  email: string;
  website: string;
  direktur: string;
  nip_direktur: string;
  nama_wadir: string;
  nip_wadir: string;
  status_akreditasi: string;
  kd_provinsi: number;
  provinsi: string;
  kd_kota: number;
  kota: string;
  kd_kecamatan: number;
  kecamatan: string;
  kd_desa: number;
  desa: string;
  detail_alamat: string;
  jalan: string;
  kodepos: string;
  contact_person: string;
  no_telp_contact_person: string;
  email_contact_person: string;
  color_schema: string;
  layout: string;
  topbar_color: string;
  sidebar_size: string;
  sidebar_view: string;
  sidebar_color: string;
  is_active: boolean;
  keterangan: string;
  foto_rs: string;
  foto_rs_url: string;
  logo_rs: string;
  logo_rs_url: string;
  favicon: string;
  favicon_url: string;
  kop_surat_logo_kiri: string;
  kop_surat_logo_kiri_url: string;
  kop_surat_logo_kanan: string;
  kop_surat_logo_kanan_url: string;
  logo_sm: string;
  logo_sm_url: string;
}

// 1. Definisikan struktur data API
export interface PegawaiData {
  kd: number;
  nip: string;
  nama_lengkap: string;
  gelar: string;
  nik: string;
  kd_jabatan: number;
  jabatan: string;
  kd_jenis_kelamin: number;
  jenis_kelamin: string;
  alamat_lengkap: string;
  rt: string;
  rw: string;
  kd_provinsi: number;
  provinsi: string;
  kd_kabkot: number;
  kabkot: string;
  kd_kecamatan: number;
  kecamatan: string;
  kd_desa: number;
  desa: string;
  telp: string;
  email: string;
  foto: string;
  foto_url: string;
  jenis_pegawai: string;
}

// 2. Definisikan tipe untuk return fungsi
export interface CheckIdentityResponse {
  success: boolean;
  error: string;
  data: PegawaiData | null;
}

export interface JadwalData {
  id: string;
  id_unit_layanan: string;
  kd_instalasi: string;
  instalasi: string;
  kd_layanan: number;
  layanan: string;
  kd_gedung: number;
  gedung: string;
  kd_ruangan: number;
  ruangan: string;
  tanggal: string;
  mulai: string;
  selesai: string;
  absen_datang: string;
  absen_pulang: string;
  keterangan_absen: string;
  keterangan_terlambat: string;
  foto_absen_datang: string;
  foto_url_absen_datang: string;
  foto_absen_pulang: string;
  foto_url_absen_pulang: string;
}

export interface FetchDataResponse {
  success: boolean;
  error: string;
  biodata: PegawaiData | null;
  jadwals: JadwalData[];
}

export interface ApiResponse<T = any> {
  statusCode: number;
  response: T | null;
  errors: string | unknown;
}