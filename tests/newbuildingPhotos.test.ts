import { describe, expect, it } from 'vitest';
import { EVIDENCE_STORE, FINDING_STORE, PHOTO_BUCKET, PHOTO_CAPTION_MAX, checkPhotoFile, evidenceFolder, evidenceRef, groupEvidence, normalizeCaption, photoCode, photoPath, photoSummary, photoTitle, sortPhotos, thumbPath } from '../lib/newbuildingPhotos';

describe('Foto temuan', () => {
  it('kode foto dan rujukan lengkap', () => {
    expect(photoCode(2)).toBe('Foto 2');
    expect(photoCode(null)).toBe('Foto');
    expect(photoTitle(7, 2)).toBe('PL-007 / Foto 2');
    expect(photoTitle(null, 2)).toBe('Foto 2');
  });

  it('pemeriksaan file: hanya JPG, PNG, WEBP dan tidak terlalu besar', () => {
    expect(checkPhotoFile({ type: 'image/jpeg', size: 3 * 1024 * 1024 })).toBeNull();
    expect(checkPhotoFile({ type: 'IMAGE/PNG', size: 1000 })).toBeNull();
    expect(checkPhotoFile({ type: 'image/webp', size: 1000 })).toBeNull();
    expect(checkPhotoFile({ type: 'image/gif', size: 1000 })).not.toBeNull();
    expect(checkPhotoFile({ type: 'application/pdf', size: 1000 })).not.toBeNull();
    expect(checkPhotoFile({ type: 'image/jpeg', size: 31 * 1024 * 1024 })).not.toBeNull();
  });

  it('lokasi berkas diawali id akun lalu proyek dan temuan', () => {
    expect(photoPath('u1', 'p1', 'f1', 'x')).toBe('u1/p1/f1/x.jpg');
    expect(PHOTO_BUCKET).toBe('newbuilding-photos');
  });

  it('thumbnail disimpan di folder yang sama dengan akhiran .thumb.jpg', () => {
    expect(thumbPath('u1/p1/f1/x.jpg')).toBe('u1/p1/f1/x.thumb.jpg');
    expect(thumbPath(thumbPath('a/b.jpg'))).toBe('a/b.thumb.thumb.jpg');
  });

  it('keterangan: dipangkas, kosong jadi null, dibatasi panjangnya', () => {
    expect(normalizeCaption('  las retak  ')).toBe('las retak');
    expect(normalizeCaption('   ')).toBeNull();
    expect(normalizeCaption('a'.repeat(300))?.length).toBe(PHOTO_CAPTION_MAX);
  });

  it('urutan menurut nomor foto, tanpa nomor di akhir, stabil', () => {
    const rows = [
      { id: 'c', seq: null },
      { id: 'b', seq: 2 },
      { id: 'a', seq: 1 },
      { id: 'd', seq: null },
    ];
    expect(sortPhotos(rows).map((r) => r.id)).toEqual(['a', 'b', 'c', 'd']);
    expect(rows.map((r) => r.id)).toEqual(['c', 'b', 'a', 'd']);
  });

  it('ringkasan jumlah foto per fase', () => {
    expect(photoSummary([])).toBe('');
    expect(photoSummary([{ phase: 'temuan' }])).toBe('1 foto (1 temuan)');
    expect(photoSummary([{ phase: 'temuan' }, { phase: 'perbaikan' }, { phase: 'temuan' }])).toBe('3 foto (2 temuan, 1 perbaikan)');
    expect(photoSummary([{ phase: 'perbaikan' }])).toBe('1 foto (1 perbaikan)');
  });
});

describe('Foto bukti uji (Sea trial dan Uji tangki)', () => {
  it('rujukan induk: jenis lalu kunci; folder Storage hanya berisi huruf, angka, garis', () => {
    expect(evidenceRef('seatrial', 'anchor')).toBe('seatrial:anchor');
    expect(evidenceRef('tank-leak', 'a1b2')).toBe('tank-leak:a1b2');
    expect(evidenceFolder('seatrial:anchor')).toBe('seatrial-anchor');
    expect(evidenceFolder('tank-struct:3f2c-aa')).toBe('tank-struct-3f2c-aa');
    // id temuan (uuid) tidak berubah, jadi jalur foto temuan yang lama tetap sama
    expect(evidenceFolder('3f2c8a10-1b2c-4d5e-8f90-123456789abc')).toBe('3f2c8a10-1b2c-4d5e-8f90-123456789abc');
    expect(photoPath('u1', 'p1', evidenceFolder('seatrial:anchor'), 'x')).toBe('u1/p1/seatrial-anchor/x.jpg');
  });

  it('ringkasan foto bukti tanpa pembagian fase', () => {
    expect(photoSummary([{ phase: 'bukti' }])).toBe('1 foto');
    expect(photoSummary([{ phase: 'bukti' }, { phase: 'bukti' }, { phase: 'bukti' }])).toBe('3 foto');
  });

  it('foto bukti hanya satu fase; foto temuan tetap dua', () => {
    expect(EVIDENCE_STORE.phases).toEqual(['bukti']);
    expect(EVIDENCE_STORE.table).toBe('nb_evidence_photos');
    expect(FINDING_STORE.phases).toEqual(['temuan', 'perbaikan']);
    expect(FINDING_STORE.table).toBe('nb_finding_photos');
    expect(FINDING_STORE.keyCol).toBe('finding_id');
  });

  it('mengelompokkan baris per rujukan', () => {
    const m = groupEvidence([
      { ref: 'seatrial:anchor', phase: 'bukti' },
      { ref: 'tank-leak:t1', phase: 'bukti' },
      { ref: 'seatrial:anchor', phase: 'bukti' },
    ]);
    expect(m['seatrial:anchor']).toHaveLength(2);
    expect(m['tank-leak:t1']).toHaveLength(1);
    expect(m['seatrial:none']).toBeUndefined();
  });
});
