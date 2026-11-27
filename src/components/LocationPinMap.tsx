import React, { useEffect, useRef, useState } from 'react';
import {
  APIProvider,
  APILoadingStatus,
  AdvancedMarker,
  Map as GoogleMap,
  Pin,
  useApiLoadingStatus,
  useMap,
  type MapMouseEvent,
} from '@vis.gl/react-google-maps';
import { Crosshair, MapPin, Navigation } from 'lucide-react';
import { WILAYAH_LIST, WILAYAH_META } from '../data/bersatuData';
import { detectNearestWilayah } from '../services/bersatuStore';
import {
  GMP_ATTRIBUTION_IDS,
  GMP_MAP_ID,
  getGoogleMapsApiKey,
} from '../services/googleMapsConfig';
import type { Wilayah } from '../types/bersatu';

interface LocationPinMapProps {
  lat: string;
  lng: string;
  onChangeCoordinates: (lat: string, lng: string, detectedWilayah: Wilayah) => void;
  onToast: (msg: string, type?: 'ok' | 'err') => void;
}

const DEFAULT_CENTER: [number, number] = [3.3274, 117.5785]; // Kota Tarakan / Kaltara

interface CameraTarget {
  lat: number;
  lng: number;
  zoom: number;
  nonce: number;
}

function CameraController({ target }: { target: CameraTarget | null }) {
  const map = useMap();
  useEffect(() => {
    if (!map || !target) return;
    map.panTo({ lat: target.lat, lng: target.lng });
    map.setZoom(target.zoom);
  }, [map, target]);
  return null;
}

interface FallbackPadProps {
  hasCoords: boolean;
  parsedLat: number;
  parsedLng: number;
  onDropPin: (nextLat: number, nextLng: number) => void;
}

function FallbackCoordinatePad({
  hasCoords,
  parsedLat,
  parsedLng,
  onDropPin,
}: FallbackPadProps) {
  const handleFallbackClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    const px = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width));
    const py = Math.min(1, Math.max(0, (e.clientY - r.top) / r.height));
    // Kaltara bbox roughly: lat 2.5 .. 4.4, lng 115.8 .. 118.1
    const nextLat = 4.4 - py * (4.4 - 2.5);
    const nextLng = 115.8 + px * (118.1 - 115.8);
    onDropPin(nextLat, nextLng);
  };

  return (
    <div
      onClick={handleFallbackClick}
      role="button"
      tabIndex={0}
      aria-label="Kanvas pilih koordinat Kalimantan Utara"
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          onDropPin(DEFAULT_CENTER[0], DEFAULT_CENTER[1]);
        }
      }}
      className="relative w-full h-[260px] sm:h-[280px] bg-gradient-to-br from-[#E5EFFB] via-[#EFEBE1] to-[#DDF3E2] cursor-crosshair select-none overflow-hidden"
    >
      <div className="absolute inset-0 opacity-30 bg-[radial-gradient(#023976_1px,transparent_1px)] [background-size:20px_20px]" />
      <div className="absolute top-3 left-3 flex items-center gap-1.5 rounded-lg bg-white/90 px-2.5 py-1 text-[11px] font-semibold text-[#023976] border border-[#DFD8C8]">
        <Navigation className="w-3.5 h-3.5 text-[#048797]" />
        Klik area peta Kaltara untuk menjatuhkan pin koordinat
      </div>
      {hasCoords && (
        <div
          className="absolute -translate-x-1/2 -translate-y-full pointer-events-none"
          style={{
            left: `${Math.min(92, Math.max(8, ((parsedLng - 115.8) / (118.1 - 115.8)) * 100))}%`,
            top: `${Math.min(90, Math.max(15, ((4.4 - parsedLat) / (4.4 - 2.5)) * 100))}%`,
          }}
        >
          <div className="flex flex-col items-center">
            <MapPin className="w-7 h-7 text-[#023976] fill-[#F0AF10]" />
            <span className="mt-0.5 rounded bg-[#023976] px-1.5 py-0.5 font-mono-num text-[10px] text-white">
              {parsedLat.toFixed(4)}, {parsedLng.toFixed(4)}
            </span>
          </div>
        </div>
      )}
    </div>
  );
}

interface GooglePinMapBodyProps {
  hasCoords: boolean;
  parsedLat: number;
  parsedLng: number;
  markerPos: google.maps.LatLngLiteral;
  cameraTarget: CameraTarget | null;
  onDropPin: (nextLat: number, nextLng: number) => void;
}

function GooglePinMapBody({
  hasCoords,
  parsedLat,
  parsedLng,
  markerPos,
  cameraTarget,
  onDropPin,
}: GooglePinMapBodyProps) {
  const status = useApiLoadingStatus();

  if (
    status === APILoadingStatus.FAILED ||
    status === APILoadingStatus.AUTH_FAILURE
  ) {
    return (
      <FallbackCoordinatePad
        hasCoords={hasCoords}
        parsedLat={parsedLat}
        parsedLng={parsedLng}
        onDropPin={onDropPin}
      />
    );
  }

  return (
    <div className="w-full h-[260px] sm:h-[280px] relative">
      <GoogleMap
        mapId={GMP_MAP_ID}
        internalUsageAttributionIds={GMP_ATTRIBUTION_IDS}
        defaultCenter={{ lat: markerPos.lat, lng: markerPos.lng }}
        defaultZoom={hasCoords ? 13 : 8}
        gestureHandling="greedy"
        mapTypeControl={false}
        streetViewControl={false}
        fullscreenControl={true}
        style={{ width: '100%', height: '100%' }}
        onClick={(ev: MapMouseEvent) => {
          if (ev.detail.latLng) {
            onDropPin(ev.detail.latLng.lat, ev.detail.latLng.lng);
          }
        }}
      >
        <CameraController target={cameraTarget} />
        <AdvancedMarker
          position={markerPos}
          draggable
          title="Titik Lokasi Kejadian (seret untuk menyesuaikan)"
          onDragEnd={(ev) => {
            if (ev.latLng) {
              onDropPin(ev.latLng.lat(), ev.latLng.lng());
            }
          }}
        >
          <Pin
            background="#023976"
            borderColor="#FFD354"
            glyphColor="#FFD354"
            scale={1.15}
          />
        </AdvancedMarker>
      </GoogleMap>
    </div>
  );
}

export function LocationPinMap({
  lat,
  lng,
  onChangeCoordinates,
  onToast,
}: LocationPinMapProps) {
  const onChangeRef = useRef(onChangeCoordinates);
  onChangeRef.current = onChangeCoordinates;

  const [geoLoading, setGeoLoading] = useState(false);
  const [cameraTarget, setCameraTarget] = useState<CameraTarget | null>(null);
  const apiKey = getGoogleMapsApiKey();

  const parsedLat = parseFloat(lat);
  const parsedLng = parseFloat(lng);
  const hasCoords = !Number.isNaN(parsedLat) && !Number.isNaN(parsedLng);

  const markerPos: google.maps.LatLngLiteral = {
    lat: hasCoords ? parsedLat : DEFAULT_CENTER[0],
    lng: hasCoords ? parsedLng : DEFAULT_CENTER[1],
  };

  const setPin = (nextLat: number, nextLng: number, pan = true) => {
    const sLat = nextLat.toFixed(6);
    const sLng = nextLng.toFixed(6);
    const detected = detectNearestWilayah(sLat, sLng);
    onChangeRef.current(sLat, sLng, detected);
    if (pan) {
      setCameraTarget({
        lat: nextLat,
        lng: nextLng,
        zoom: 13,
        nonce: Date.now() + Math.random(),
      });
    }
  };

  const handleGetGps = () => {
    if (!navigator.geolocation) {
      onToast('Perangkat Anda tidak mendukung fitur GPS browser.', 'err');
      return;
    }
    setGeoLoading(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setPin(pos.coords.latitude, pos.coords.longitude, true);
        setGeoLoading(false);
        onToast('Titik GPS berhasil ditempatkan di Google Maps.');
      },
      () => {
        setGeoLoading(false);
        onToast('Izin lokasi belum aktif. Anda dapat mengetuk peta atau memilih wilayah.', 'err');
      },
      { timeout: 8000 }
    );
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-semibold text-[#525D73]">
          Ketuk peta Google Maps atau seret pin untuk menentukan lokasi kejadian (opsional)
        </span>
        <button
          type="button"
          onClick={handleGetGps}
          disabled={geoLoading}
          className="btn-3d btn-3d-ivory !min-h-[36px] !px-3.5 !text-xs"
        >
          <Crosshair className="w-3.5 h-3.5 text-[#048797]" />
          {geoLoading ? 'Mengambil GPS…' : 'Gunakan GPS Otomatis'}
        </button>
      </div>

      {/* Quick focus buttons for the 5 Kaltara regencies */}
      <div className="flex flex-wrap gap-1.5">
        {WILAYAH_LIST.map((w) => {
          const meta = WILAYAH_META[w];
          return (
            <button
              key={w}
              type="button"
              onClick={() => {
                setPin(meta.lat, meta.lng, true);
                onToast(`Peta dipusatkan ke ${w} (${meta.kode}).`);
              }}
              className="px-2.5 py-1 rounded-lg border border-[#DFD8C8] bg-[#F8F7F4] hover:border-[#023976] hover:bg-white text-[11px] font-semibold text-[#023976] transition cursor-pointer whitespace-nowrap"
            >
              {meta.kode} · {meta.ibukota}
            </button>
          );
        })}
      </div>

      <div className="rounded-xl overflow-hidden border border-[#DFD8C8] bg-[#EFEBE1] shadow-[inset_0_2px_4px_rgba(2,57,118,0.04)]">
        {apiKey ? (
          <APIProvider
            apiKey={apiKey}
            libraries={['marker']}
            language="id"
            region="ID"
          >
            <GooglePinMapBody
              hasCoords={hasCoords}
              parsedLat={parsedLat}
              parsedLng={parsedLng}
              markerPos={markerPos}
              cameraTarget={cameraTarget}
              onDropPin={(nextLat, nextLng) => setPin(nextLat, nextLng, false)}
            />
          </APIProvider>
        ) : (
          <FallbackCoordinatePad
            hasCoords={hasCoords}
            parsedLat={parsedLat}
            parsedLng={parsedLng}
            onDropPin={(nextLat, nextLng) => setPin(nextLat, nextLng, false)}
          />
        )}
      </div>
    </div>
  );
}
