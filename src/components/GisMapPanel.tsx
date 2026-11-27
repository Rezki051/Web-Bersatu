import React, { useEffect, useMemo, useState } from 'react';
import {
  APIProvider,
  APILoadingStatus,
  AdvancedMarker,
  InfoWindow,
  Map as GoogleMap,
  Pin,
  useAdvancedMarkerRef,
  useApiLoadingStatus,
  useMap,
} from '@vis.gl/react-google-maps';
import { Building2, Landmark, MapPin, Navigation } from 'lucide-react';
import { SPATIAL_FACILITIES, WILAYAH_LIST, WILAYAH_META } from '../data/bersatuData';
import { getMapPointsAsync, isPusatRole, type MapPoint } from '../services/bersatuStore';
import {
  GMP_ATTRIBUTION_IDS,
  GMP_MAP_ID,
  getGoogleMapsApiKey,
} from '../services/googleMapsConfig';
import type {
  EwsLevel,
  PublicUser,
  ReportFilter,
  SpatialFacility,
} from '../types/bersatu';
import { EwsBadge } from './EwsBadge';

interface GisMapPanelProps {
  user: PublicUser;
  onOpenReport: (id: string) => void;
}

type SelectedNode =
  | {
      kind: 'incident';
      point: MapPoint;
      marker: google.maps.marker.AdvancedMarkerElement;
    }
  | {
      kind: 'facility';
      facility: SpatialFacility;
      marker: google.maps.marker.AdvancedMarkerElement;
    };

const EWS_PIN_COLORS: Record<EwsLevel, { bg: string; label: string }> = {
  Hijau: { bg: '#188830', label: 'AMAN' },
  Kuning: { bg: '#B67B00', label: 'WASPADA' },
  Merah: { bg: '#C62828', label: 'DARURAT' },
  '': { bg: '#525D73', label: 'BARU' },
};

interface MarkerWithRefProps {
  position: google.maps.LatLngLiteral;
  title: string;
  zIndex?: number;
  onMarkerClick: (marker: google.maps.marker.AdvancedMarkerElement) => void;
  children: React.ReactNode;
}

function AdvancedMarkerWithRef({
  position,
  title,
  zIndex,
  onMarkerClick,
  children,
}: MarkerWithRefProps) {
  const [markerRef, marker] = useAdvancedMarkerRef();
  return (
    <AdvancedMarker
      ref={markerRef}
      position={position}
      title={title}
      zIndex={zIndex}
      onClick={() => {
        if (marker) {
          onMarkerClick(marker);
        }
      }}
    >
      {children}
    </AdvancedMarker>
  );
}

function BoundsFitter({ coords }: { coords: google.maps.LatLngLiteral[] }) {
  const map = useMap();

  useEffect(() => {
    if (!map || coords.length === 0) return;
    if (coords.length === 1) {
      map.panTo(coords[0]);
      map.setZoom(13);
      return;
    }
    const bounds = new google.maps.LatLngBounds();
    coords.forEach((c) => bounds.extend(c));
    map.fitBounds(bounds, 48);
  }, [map, coords]);

  return null;
}

function FallbackSpatialCards({
  displayedIncidents,
  onOpenReport,
}: {
  displayedIncidents: MapPoint[];
  onOpenReport: (id: string) => void;
}) {
  return (
    <div className="p-6 bg-[#EFEBE1] min-h-[460px] space-y-4">
      <div className="flex items-center gap-2 text-[#023976] font-bold">
        <Navigation className="w-5 h-5" />
        <span>Tampilan Koordinat Spasial Kalimantan Utara</span>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {displayedIncidents.map((p) => (
          <div
            key={p.id}
            className="bg-white rounded-xl border border-[#DFD8C8] p-4 flex flex-col justify-between gap-3"
          >
            <div>
              <div className="flex items-center justify-between gap-2 mb-1">
                <span className="font-mono-num text-xs font-bold text-[#048797]">
                  {p.id}
                </span>
                <EwsBadge ews={p.ews} size="sm" />
              </div>
              <h4 className="font-display text-base font-bold text-[#023976] mb-1">
                {p.judul}
              </h4>
              <p className="text-xs text-[#525D73] m-0">
                <MapPin className="w-3.5 h-3.5 inline mr-1" />
                {p.wilayah} ({p.lat.toFixed(4)}, {p.lng.toFixed(4)})
              </p>
            </div>
            <button
              type="button"
              onClick={() => onOpenReport(p.id)}
              className="btn-3d btn-3d-navy !min-h-[36px] !text-xs w-full"
            >
              Buka Rincian
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}

interface GisGoogleMapBodyProps {
  displayedIncidents: MapPoint[];
  visibleFacilities: SpatialFacility[];
  onOpenReport: (id: string) => void;
}

function GisGoogleMapBody({
  displayedIncidents,
  visibleFacilities,
  onOpenReport,
}: GisGoogleMapBodyProps) {
  const status = useApiLoadingStatus();
  const [selected, setSelected] = useState<SelectedNode | null>(null);

  const allCoords = useMemo<google.maps.LatLngLiteral[]>(() => {
    const list: google.maps.LatLngLiteral[] = [];
    displayedIncidents.forEach((p) => list.push({ lat: p.lat, lng: p.lng }));
    visibleFacilities.forEach((f) => list.push({ lat: f.lat, lng: f.lng }));
    return list;
  }, [displayedIncidents, visibleFacilities]);

  useEffect(() => {
    setSelected(null);
  }, [displayedIncidents, visibleFacilities]);

  if (
    status === APILoadingStatus.FAILED ||
    status === APILoadingStatus.AUTH_FAILURE
  ) {
    return (
      <FallbackSpatialCards
        displayedIncidents={displayedIncidents}
        onOpenReport={onOpenReport}
      />
    );
  }

  return (
    <div className="w-full h-[460px] sm:h-[520px] relative bg-[#EFEBE1]">
      <GoogleMap
        mapId={GMP_MAP_ID}
        internalUsageAttributionIds={GMP_ATTRIBUTION_IDS}
        defaultCenter={{ lat: 3.4, lng: 117.1 }}
        defaultZoom={8}
        gestureHandling="greedy"
        streetViewControl={false}
        style={{ width: '100%', height: '100%' }}
        onClick={() => setSelected(null)}
      >
        <BoundsFitter coords={allCoords} />

        {visibleFacilities.map((fac) => {
          const isPosko = fac.tipe === 'posko';
          const bg = isPosko ? '#023976' : '#048797';
          return (
            <AdvancedMarkerWithRef
              key={fac.id}
              position={{ lat: fac.lat, lng: fac.lng }}
              title={`${isPosko ? 'POSKO FKUB' : 'RUMAH IBADAH'} · ${fac.nama}`}
              zIndex={10}
              onMarkerClick={(marker) =>
                setSelected({ kind: 'facility', facility: fac, marker })
              }
            >
              <Pin
                background={bg}
                borderColor="#FFD354"
                glyphColor="#FFD354"
                scale={0.92}
              />
            </AdvancedMarkerWithRef>
          );
        })}

        {displayedIncidents.map((p, idx) => {
          const st = EWS_PIN_COLORS[p.ews] || EWS_PIN_COLORS[''];
          const priorityZ = p.ews === 'Merah' ? 40 : p.ews === 'Kuning' ? 30 : 20;
          return (
            <AdvancedMarkerWithRef
              key={p.id}
              position={{ lat: p.lat, lng: p.lng }}
              title={`${st.label} · ${p.id} — ${p.judul}`}
              zIndex={priorityZ + idx * 0.01}
              onMarkerClick={(marker) =>
                setSelected({ kind: 'incident', point: p, marker })
              }
            >
              <Pin
                background={st.bg}
                borderColor="#FFFFFF"
                glyphColor="#FFFFFF"
                scale={1.08}
              />
            </AdvancedMarkerWithRef>
          );
        })}

        {selected && selected.kind === 'incident' && (
          <InfoWindow
            anchor={selected.marker}
            maxWidth={270}
            onCloseClick={() => setSelected(null)}
          >
            <div className="p-1 min-w-[200px] text-[#182135]">
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <span className="font-mono-num text-xs font-bold text-[#023976]">
                  {selected.point.id}
                </span>
                <EwsBadge ews={selected.point.ews} size="sm" />
              </div>
              <p className="font-bold text-sm text-[#023976] mb-1 leading-snug">
                {selected.point.judul}
              </p>
              <p className="text-xs text-[#525D73] mb-3">
                {selected.point.wilayah} ({selected.point.lat.toFixed(4)},{' '}
                {selected.point.lng.toFixed(4)})
              </p>
              <button
                type="button"
                onClick={() => onOpenReport(selected.point.id)}
                className="w-full rounded-lg bg-[#023976] hover:bg-[#0450A3] text-white text-xs font-bold px-3 py-2 cursor-pointer transition"
              >
                Buka Rincian Laporan
              </button>
            </div>
          </InfoWindow>
        )}

        {selected && selected.kind === 'facility' && (
          <InfoWindow
            anchor={selected.marker}
            maxWidth={270}
            onCloseClick={() => setSelected(null)}
          >
            <div className="p-1 min-w-[200px] text-[#182135]">
              <span
                className={`inline-block text-[10px] font-bold uppercase px-2 py-0.5 rounded mb-1.5 ${
                  selected.facility.tipe === 'posko'
                    ? 'bg-[#023976] text-white'
                    : 'bg-[#048797] text-white'
                }`}
              >
                {selected.facility.tipe === 'posko' ? 'POSKO FKUB' : 'RUMAH IBADAH'}
              </span>
              <p className="font-bold text-sm text-[#023976] mb-1 leading-snug">
                {selected.facility.nama}
              </p>
              <p className="text-xs text-[#525D73] mb-1">
                {selected.facility.alamat} ({selected.facility.wilayah})
              </p>
              <p className="text-[11px] text-[#182135] m-0">
                {selected.facility.keterangan}
              </p>
            </div>
          </InfoWindow>
        )}
      </GoogleMap>
    </div>
  );
}

export function GisMapPanel({ user, onOpenReport }: GisMapPanelProps) {
  const [filter, setFilter] = useState<ReportFilter>({});
  const [points, setPoints] = useState<MapPoint[]>([]);
  const [showIncidents, setShowIncidents] = useState(true);
  const [showPosko, setShowPosko] = useState(true);
  const [showRumahIbadah, setShowRumahIbadah] = useState(true);
  const apiKey = getGoogleMapsApiKey();

  const allowedWilayah = useMemo(
    () =>
      isPusatRole(user.role)
        ? WILAYAH_LIST
        : WILAYAH_LIST.filter((w) => w === user.wilayah),
    [user.role, user.wilayah]
  );

  const visibleFacilities = useMemo(
    () =>
      SPATIAL_FACILITIES.filter((f) => {
        if (!allowedWilayah.includes(f.wilayah)) return false;
        if (filter.wilayah && f.wilayah !== filter.wilayah) return false;
        if (f.tipe === 'posko' && !showPosko) return false;
        if (f.tipe === 'rumah-ibadah' && !showRumahIbadah) return false;
        return true;
      }),
    [allowedWilayah, filter.wilayah, showPosko, showRumahIbadah]
  );

  useEffect(() => {
    let active = true;
    getMapPointsAsync(user, filter).then((pts) => {
      if (active) setPoints(pts);
    });
    return () => {
      active = false;
    };
  }, [filter.wilayah, filter.ews, user]);

  const displayedIncidents = showIncidents ? points : [];

  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#023976] mb-1">
          Peta Spasial Geospasial Kaltara
        </h1>
        <p className="text-sm text-[#525D73] m-0">
          Pemetaan koordinat insiden 5 kab/kota perbatasan melalui Google Maps dilengkapi lapisan Posko FKUB dan Rumah Ibadah Kalimantan Utara.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[300px_1fr] gap-5 items-start">
        <div className="card-3d p-5 space-y-4">
          <h3 className="font-display text-lg font-bold text-[#023976] m-0">
            Filter &amp; Lapisan Spasial
          </h3>

          <div>
            <label htmlFor="map-wil" className="block text-xs font-bold uppercase tracking-wider text-[#525D73] mb-1.5">
              Wilayah Kab/Kota
            </label>
            <select
              id="map-wil"
              value={filter.wilayah || ''}
              onChange={(e) => setFilter((f) => ({ ...f, wilayah: e.target.value || undefined }))}
              className="w-full rounded-xl border border-[#DFD8C8] bg-[#F8F7F4] px-3 py-2 text-sm"
            >
              <option value="">Semua Wilayah Terotorisasi</option>
              {allowedWilayah.map((w) => (
                <option key={w} value={w}>
                  {w} ({WILAYAH_META[w].kode})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="map-ews" className="block text-xs font-bold uppercase tracking-wider text-[#525D73] mb-1.5">
              Status EWS Insiden
            </label>
            <select
              id="map-ews"
              value={filter.ews || ''}
              onChange={(e) => setFilter((f) => ({ ...f, ews: e.target.value || undefined }))}
              className="w-full rounded-xl border border-[#DFD8C8] bg-[#F8F7F4] px-3 py-2 text-sm"
            >
              <option value="">Semua Status</option>
              <option value="Hijau">Hijau (Kondusif / Rendah)</option>
              <option value="Kuning">Kuning (Waspada / Sedang)</option>
              <option value="Merah">Merah (Darurat / Tinggi)</option>
              <option value="-">Belum Dinilai</option>
            </select>
          </div>

          <div className="pt-2 border-t border-[#DFD8C8] space-y-2">
            <p className="text-xs font-bold uppercase tracking-wider text-[#525D73] m-0">
              Lapisan Peta Aktif
            </p>
            <label className="flex items-center justify-between gap-2 text-xs font-semibold text-[#182135] cursor-pointer py-1">
              <span className="flex items-center gap-2">
                <MapPin className="w-4 h-4 text-[#C62828]" />
                Titik Insiden Laporan ({points.length})
              </span>
              <input
                type="checkbox"
                checked={showIncidents}
                onChange={(e) => setShowIncidents(e.target.checked)}
                className="w-4 h-4 accent-[#023976]"
              />
            </label>
            <label className="flex items-center justify-between gap-2 text-xs font-semibold text-[#182135] cursor-pointer py-1">
              <span className="flex items-center gap-2">
                <Landmark className="w-4 h-4 text-[#023976]" />
                Posko FKUB &amp; Kemenag ({SPATIAL_FACILITIES.filter((f) => f.tipe === 'posko' && (!filter.wilayah || f.wilayah === filter.wilayah) && allowedWilayah.includes(f.wilayah)).length})
              </span>
              <input
                type="checkbox"
                checked={showPosko}
                onChange={(e) => setShowPosko(e.target.checked)}
                className="w-4 h-4 accent-[#023976]"
              />
            </label>
            <label className="flex items-center justify-between gap-2 text-xs font-semibold text-[#182135] cursor-pointer py-1">
              <span className="flex items-center gap-2">
                <Building2 className="w-4 h-4 text-[#048797]" />
                Rumah Ibadah &amp; Simpul ({SPATIAL_FACILITIES.filter((f) => f.tipe === 'rumah-ibadah' && (!filter.wilayah || f.wilayah === filter.wilayah) && allowedWilayah.includes(f.wilayah)).length})
              </span>
              <input
                type="checkbox"
                checked={showRumahIbadah}
                onChange={(e) => setShowRumahIbadah(e.target.checked)}
                className="w-4 h-4 accent-[#023976]"
              />
            </label>
          </div>

          <div className="pt-2 border-t border-[#DFD8C8] space-y-2.5">
            <p className="text-xs font-bold uppercase tracking-wider text-[#525D73] m-0">
              Legenda Indikator
            </p>
            <div className="flex flex-wrap gap-2">
              <EwsBadge ews="Hijau" size="sm" />
              <EwsBadge ews="Kuning" size="sm" />
              <EwsBadge ews="Merah" size="sm" />
              <EwsBadge ews="" size="sm" />
            </div>
            <div className="flex flex-wrap gap-2 text-[11px] font-bold">
              <span className="px-2 py-0.5 rounded bg-[#023976] text-white border border-[#FFD354]">
                POSKO FKUB
              </span>
              <span className="px-2 py-0.5 rounded bg-[#048797] text-white border border-[#FFD354]">
                RUMAH IBADAH
              </span>
            </div>
          </div>

          <div className="pt-2 border-t border-[#DFD8C8]">
            <p className="text-xs font-semibold text-[#525D73] m-0">
              {displayedIncidents.length} insiden &middot; {visibleFacilities.length} titik fasilitas/posko aktif
            </p>
          </div>
        </div>

        <div className="card-3d overflow-hidden">
          {apiKey ? (
            <APIProvider
              apiKey={apiKey}
              libraries={['marker']}
              language="id"
              region="ID"
            >
              <GisGoogleMapBody
                displayedIncidents={displayedIncidents}
                visibleFacilities={visibleFacilities}
                onOpenReport={onOpenReport}
              />
            </APIProvider>
          ) : (
            <FallbackSpatialCards
              displayedIncidents={displayedIncidents}
              onOpenReport={onOpenReport}
            />
          )}

          {/* Quick Coordinate & Spatial Nodes Strip Below Map */}
          {(displayedIncidents.length > 0 || visibleFacilities.length > 0) && (
            <div className="p-4 bg-[#F8F7F4] border-t border-[#DFD8C8] space-y-4">
              {displayedIncidents.length > 0 && (
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[#525D73] mb-2">
                    Titik Laporan Masuk
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3">
                    {displayedIncidents.map((p) => {
                      const refCoord = WILAYAH_META[p.wilayah];
                      return (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => onOpenReport(p.id)}
                          className="text-left rounded-xl bg-white border border-[#DFD8C8] p-3 hover:border-[#023976] transition cursor-pointer shadow-[0_2px_0_#E6DFCE]"
                        >
                          <div className="flex items-center justify-between gap-2 mb-1">
                            <span className="font-mono-num text-[11px] font-bold text-[#048797]">
                              {p.id}
                            </span>
                            <EwsBadge ews={p.ews} size="sm" />
                          </div>
                          <p className="text-xs font-semibold text-[#182135] line-clamp-1 mb-0.5">
                            {p.judul}
                          </p>
                          <p className="text-[11px] text-[#525D73] m-0">
                            {p.wilayah} ({refCoord?.ibukota})
                          </p>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {visibleFacilities.length > 0 && (
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[#525D73] mb-2">
                    Posko FKUB &amp; Simpul Rumah Ibadah
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3">
                    {visibleFacilities.map((fac) => (
                      <div
                        key={fac.id}
                        className="rounded-xl bg-white border border-[#DFD8C8] p-3"
                      >
                        <div className="flex items-center justify-between gap-2 mb-1">
                          <span
                            className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded ${
                              fac.tipe === 'posko'
                                ? 'bg-[#E5EFFB] text-[#023976]'
                                : 'bg-[#D9F1F4] text-[#046B78]'
                            }`}
                          >
                            {fac.tipe === 'posko' ? 'Posko FKUB' : 'Rumah Ibadah'}
                          </span>
                          <span className="font-mono-num text-[10px] text-[#525D73]">
                            {fac.lat.toFixed(3)}, {fac.lng.toFixed(3)}
                          </span>
                        </div>
                        <p className="text-xs font-bold text-[#023976] mb-0.5">{fac.nama}</p>
                        <p className="text-[11px] text-[#525D73] m-0">
                          {fac.alamat} &middot; {fac.wilayah}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
