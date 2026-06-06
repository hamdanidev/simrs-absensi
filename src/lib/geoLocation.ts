import inside from 'point-in-polygon';
import { NIK_KHUSUS, RSUDAM_LOCATION } from '../constants/geolocation';
import { fetchBasicData } from './api';

// 1. Definisikan Interface untuk hasil kembalian dari pengecekan absensi
export interface AttendanceResult {
  gpsLat: number;
  gpsLon: number;
  locationName: string;
  specialNik: any; // Ubah 'any' menjadi tipe data yang lebih spesifik jika memungkinkan (misal: string[] atau number)
  status: 'inside' | 'outside';
}

export function checkAttendanceReq(): Promise<AttendanceResult> {
  return new Promise(async (resolve, reject) => {
    try {
      // 1. Get polygon area from API
      const response = await fetchBasicData(RSUDAM_LOCATION);
      // point-in-polygon membutuhkan array of coordinate pairs [longitude, latitude]
      const polygon: number[][] = response.polygon; 
      
      const response2 = await fetchBasicData(NIK_KHUSUS);
      const specialNik = response2.data || 0;

      if (!polygon || polygon.length === 0) {
        reject('Polygon data not available.');
        return;
      }

      if (!navigator.geolocation) {
        reject('Geolocation not supported.');
        return;
      }

      // 3. Get GPS location from browser
      navigator.geolocation.getCurrentPosition(
        async (position: GeolocationPosition) => {
          const gpsLat = position.coords.latitude;
          const gpsLon = position.coords.longitude;

          let locationName = '';
          try {
            const geoResponse = await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${gpsLat}&lon=${gpsLon}`);
            const data = await geoResponse.json();
            locationName = data.display_name || 'Unknown location';
          } catch (error) {
            console.error('Error fetching location:', error);
            locationName = 'Unknown location';
          }

          // Pastikan userPoint di-cast sebagai [number, number] sesuai standar GeoJSON/point-in-polygon
          const userPoint: [number, number] = [gpsLon, gpsLat];
          
          const result = {
            gpsLat,
            gpsLon,
            locationName,
            specialNik
          };

          if (inside(userPoint, polygon)) {
            resolve({ ...result, status: 'inside' });
          } else {
            resolve({ ...result, status: 'outside' });
          }
        },
        (error: GeolocationPositionError) => {
          if (error.code === error.PERMISSION_DENIED) {
            reject('Izin lokasi ditolak. Silakan izinkan lokasi di pengaturan perangkat Anda.');
          } else {
            reject('Error getting location: ' + error.message);
          }
        },
        {
          enableHighAccuracy: true, // Meminta lokasi akurat
          timeout: 10000,           // Maksimal menunggu 10 detik
          maximumAge: 0             // Tidak memakai cache lama
        }
      );
    } catch (error) {
      console.error('Error in checkAttendance:', error);
      reject('Error processing attendance.');
    }
  });
}

// Haversine formula to calculate distance in KM
export function getDistanceFromLatLonInKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371; // Radius of the Earth in km
  const dLat = deg2rad(lat2 - lat1);
  const dLon = deg2rad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(deg2rad(lat1)) * Math.cos(deg2rad(lat2)) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

export function deg2rad(deg: number): number {
  return deg * (Math.PI / 180);
}