import React, { createContext, useContext, useState, useEffect } from 'react';
import { IonSpinner } from '@ionic/react';
import { HospitalConfig, PegawaiData } from '../types/hospital';
// 1. Import konfigurasi terpusat
import { APP_CONFIG } from '../config/appConfig';

interface HospitalContextType {
  config: HospitalConfig | null;
  loading: boolean;
  error: string | null;
  user: PegawaiData | null;
  setUser: React.Dispatch<React.SetStateAction<PegawaiData | null>>;
}

const HospitalContext = createContext<HospitalContextType>({
  config: null,
  loading: true,
  error: null,
  user: null,
  setUser: () => null,
});

export const HospitalProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [config, setConfig] = useState<HospitalConfig | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [user, setUser] = useState<PegawaiData | null>(null);

  const fetchHospitalConfig = async () => {
    try {
      setLoading(true);

      // 2. Gunakan APP_CONFIG.BASE_URL di sini
      const response = await fetch(`${APP_CONFIG.BASE_URL}/rumah-sakit/get-active`);

      if (!response.ok) throw new Error('Gagal memuat konfigurasi Rumah Sakit');

      const data: HospitalConfig = await response.json();

      // Menangani path relatif untuk gambar AWS S3 Presigned URL
      if (data.logo_rs_url.startsWith('/')) {
        data.logo_rs_url = `${APP_CONFIG.MEDIA_URL}${data.logo_rs_url}`;
        data.foto_rs_url = `${APP_CONFIG.MEDIA_URL}${data.foto_rs_url}`;
        data.favicon_url = `${APP_CONFIG.MEDIA_URL}${data.favicon_url}`;
      }

      setConfig(data);
    } catch (err: any) {
      setError(err.message || 'Terjadi kesalahan jaringan');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchHospitalConfig();

    const nip = localStorage.getItem('user_nip');
    
    if (nip) {
      setUser({
        nip,
        nik: localStorage.getItem('user_nik') || '',
        nama_lengkap: localStorage.getItem('user_name') || '',
        foto_url: localStorage.getItem('user_photo_url') || '',
      } as PegawaiData);
    }

  }, []);

  const logoRS = config?.logo_rs_url;

  if (loading) {
    return (
      <div className="splash-screen-container">
        <div className="splash-content animate-fade-in">
          {/* Lingkaran Logo Medis Mini */}
          <div className="splash-logo-wrapper">
            <div className="splash-pulse-ring"></div>
            <img
              src={'/images/logo.png'} // Menggunakan logo lokal sementara sebelum state terisi
              alt="SIMRS RSUDAM"
              className="splash-logo-img"
            />
          </div>

          {/* Judul Aplikasi */}
          <h1 className="splash-title">SIGER MEDIK <span className="splash-version">v2.1</span></h1>
          <p className="splash-subtitle">Sistem Informasi Manajemen Terintegrasi</p>

          {/* Indikator Loading Minimalis */}
          <div className="splash-loading-bar">
            <div className="splash-loading-progress"></div>
          </div>

          <p className="splash-secure-text">Mengamankan Koneksi SIMRS Core...</p>
        </div>
      </div>
    );
  }

  return (
    <HospitalContext.Provider value={{ config, loading, error, user, setUser, }}>
      {children}
    </HospitalContext.Provider>
  );
};

export const useHospital = () => useContext(HospitalContext);