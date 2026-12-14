import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildDashboardWheelSegments,
  computeTilt3D,
  findHoveredSegmentIndex,
} from './dashboardWheel';

test('buildDashboardWheelSegments creates 3 rich segments from verified stats and adds 4th when reach30d exists', () => {
  const three = buildDashboardWheelSegments({
    followers: '552',
    views30d: '10K+',
    posts: '119',
    reach30d: '',
    lastSyncedDate: 'IG Dashboard · 13 Dec',
  });
  assert.equal(three.length, 3);
  assert.equal(three[0].label, 'Avg. Views');
  assert.equal(three[0].value, '10K+');
  assert.equal(three[0].subtitle, '(in a month)');
  assert.equal(three[1].value, '552');
  assert.equal(three[2].value, '119');
  assert.ok(three[0].path.startsWith('M '));

  const four = buildDashboardWheelSegments({
    followers: '552',
    views30d: '10K+',
    posts: '119',
    reach30d: '9.4K',
    lastSyncedDate: 'IG Dashboard · 13 Dec',
  });
  assert.equal(four.length, 4);
  assert.equal(four[3].id, 'reach');
  assert.equal(four[3].value, '9.4K');
});

test('findHoveredSegmentIndex selects the right metric slice from pointer position around the ring', () => {
  const segments = buildDashboardWheelSegments({
    followers: '552',
    views30d: '10K+',
    posts: '119',
    reach30d: '',
    lastSyncedDate: '',
  });

  // Top-right (around 45°) belongs to segment 0 (Avg. Views)
  const seg0 = findHoveredSegmentIndex(180, 70, 100, 100, 100, segments);
  assert.equal(seg0, 0);

  // Bottom-left (around 210°) belongs to segment 1 (Followers)
  const seg1 = findHoveredSegmentIndex(60, 165, 100, 100, 100, segments);
  assert.equal(seg1, 1);

  // Top-left (around 315°) belongs to segment 2 (Posts & Reels)
  const seg2 = findHoveredSegmentIndex(40, 45, 100, 100, 100, segments);
  assert.equal(seg2, 2);

  // Exact center returns null
  const center = findHoveredSegmentIndex(100, 100, 100, 100, 100, segments);
  assert.equal(center, null);
});

test('computeTilt3D clamps bounds and calculates opposing glare coordinates', () => {
  const center = computeTilt3D(0, 0);
  assert.equal(center.rotateX, 0);
  assert.equal(center.rotateY, 0);
  assert.equal(center.glareX, 50);

  const corner = computeTilt3D(2, -2, 12);
  assert.equal(corner.rotateX, 12);
  assert.equal(corner.rotateY, 12);
  assert.equal(corner.glareX, 100);
  assert.equal(corner.glareY, 0);
});
