import type { InstagramDashboardStats } from '../data/creatorConfig';

export interface DashboardWheelSegment {
  id: 'views' | 'followers' | 'posts' | 'reach';
  label: string;
  shortLabel: string;
  value: string;
  subtitle: string;
  colorStart: string;
  colorEnd: string;
  glowRgba: string;
  startAngle: number;
  endAngle: number;
  midAngle: number;
  path: string;
  popX: number;
  popY: number;
}

export interface Tilt3DState {
  rotateX: number;
  rotateY: number;
  shiftX: number;
  shiftY: number;
  glareX: number;
  glareY: number;
}

/**
 * Computes smooth 3D tilt angles, parallax shift, and specular glare coordinates
 * from normalized pointer coordinates (-1..1). Used by both the 3D Chibi Avatars
 * and the 3D Instagram Dashboard Wheel.
 */
export function computeTilt3D(
  normX: number,
  normY: number,
  maxTiltDeg = 14
): Tilt3DState {
  const clampedX = Math.max(-1, Math.min(1, normX));
  const clampedY = Math.max(-1, Math.min(1, normY));

  return {
    rotateX: Number((-clampedY * maxTiltDeg).toFixed(2)),
    rotateY: Number((clampedX * maxTiltDeg).toFixed(2)),
    shiftX: Number((clampedX * 10).toFixed(2)),
    shiftY: Number((clampedY * 10).toFixed(2)),
    glareX: Number(((clampedX + 1) * 50).toFixed(1)),
    glareY: Number(((clampedY + 1) * 50).toFixed(1)),
  };
}

function polarToCartesian(
  cx: number,
  cy: number,
  radius: number,
  angleInDegrees: number
): { x: number; y: number } {
  const rad = ((angleInDegrees - 90) * Math.PI) / 180;
  return {
    x: Number((cx + radius * Math.cos(rad)).toFixed(3)),
    y: Number((cy + radius * Math.sin(rad)).toFixed(3)),
  };
}

/**
 * Generates a crisp SVG donut-arc path between startAngle and endAngle (in degrees, 0° = top).
 */
export function createDonutArcPath(
  cx: number,
  cy: number,
  outerRadius: number,
  innerRadius: number,
  startAngle: number,
  endAngle: number
): string {
  const outerStart = polarToCartesian(cx, cy, outerRadius, startAngle);
  const outerEnd = polarToCartesian(cx, cy, outerRadius, endAngle);
  const innerEnd = polarToCartesian(cx, cy, innerRadius, endAngle);
  const innerStart = polarToCartesian(cx, cy, innerRadius, startAngle);
  const largeArc = endAngle - startAngle > 180 ? 1 : 0;

  return [
    `M ${outerStart.x} ${outerStart.y}`,
    `A ${outerRadius} ${outerRadius} 0 ${largeArc} 1 ${outerEnd.x} ${outerEnd.y}`,
    `L ${innerEnd.x} ${innerEnd.y}`,
    `A ${innerRadius} ${innerRadius} 0 ${largeArc} 0 ${innerStart.x} ${innerStart.y}`,
    'Z',
  ].join(' ');
}

/**
 * Converts Muskan's real Instagram Dashboard stats into rich, color-coded radial wheel segments.
 * Proportions are weighted visually so every real metric has a generous, tactile hover target.
 */
export function buildDashboardWheelSegments(
  stats: InstagramDashboardStats,
  cx = 150,
  cy = 150,
  outerRadius = 122,
  innerRadius = 74
): DashboardWheelSegment[] {
  const rawItems: Array<{
    id: DashboardWheelSegment['id'];
    label: string;
    shortLabel: string;
    value: string;
    subtitle: string;
    weight: number;
    colorStart: string;
    colorEnd: string;
    glowRgba: string;
  }> = [
    {
      id: 'views',
      label: 'Avg. Views',
      shortLabel: 'Avg. Views',
      value: stats.views30d.trim() || '—',
      subtitle: '(in a month)',
      weight: 44,
      colorStart: '#D64560',
      colorEnd: '#FF7890',
      glowRgba: 'rgba(214, 69, 96, 0.42)',
    },
    {
      id: 'followers',
      label: 'Instagram Followers',
      shortLabel: 'Followers',
      value: stats.followers.trim() || '—',
      subtitle: 'Verified Audience Count',
      weight: 30,
      colorStart: '#962E5C',
      colorEnd: '#CC4E84',
      glowRgba: 'rgba(150, 46, 92, 0.4)',
    },
    {
      id: 'posts',
      label: 'Instagram Posts & Reels',
      shortLabel: 'Posts & Reels',
      value: (stats.posts || '').trim() || '—',
      subtitle: 'Published Creator Content',
      weight: 26,
      colorStart: '#DC6B54',
      colorEnd: '#F59A7E',
      glowRgba: 'rgba(220, 107, 84, 0.4)',
    },
  ];

  if (stats.reach30d.trim()) {
    rawItems.push({
      id: 'reach',
      label: 'Accounts Reached',
      shortLabel: '30d Reach',
      value: stats.reach30d.trim(),
      subtitle: '30-Day Unique Reach',
      weight: 28,
      colorStart: '#B97834',
      colorEnd: '#E2A45A',
      glowRgba: 'rgba(185, 120, 52, 0.38)',
    });
  }

  const totalWeight = rawItems.reduce((sum, item) => sum + item.weight, 0);
  const gapDeg = 4;
  let cursor = 0;

  return rawItems.map((item) => {
    const sweep = (item.weight / totalWeight) * 360;
    const startAngle = cursor + gapDeg / 2;
    const endAngle = cursor + sweep - gapDeg / 2;
    const midAngle = (startAngle + endAngle) / 2;
    cursor += sweep;

    const midRad = ((midAngle - 90) * Math.PI) / 180;
    const popDistance = 8.5;

    return {
      id: item.id,
      label: item.label,
      shortLabel: item.shortLabel,
      value: item.value,
      subtitle: item.subtitle,
      colorStart: item.colorStart,
      colorEnd: item.colorEnd,
      glowRgba: item.glowRgba,
      startAngle: Number(startAngle.toFixed(2)),
      endAngle: Number(endAngle.toFixed(2)),
      midAngle: Number(midAngle.toFixed(2)),
      path: createDonutArcPath(cx, cy, outerRadius, innerRadius, startAngle, endAngle),
      popX: Number((Math.cos(midRad) * popDistance).toFixed(2)),
      popY: Number((Math.sin(midRad) * popDistance).toFixed(2)),
    };
  });
}

/**
 * Given pointer coordinates relative to wheel center, returns the matching segment index
 * when hovering over the colored ring band, or null if hovering near the center hub.
 */
export function findHoveredSegmentIndex(
  clientX: number,
  clientY: number,
  centerX: number,
  centerY: number,
  wheelRadiusPx: number,
  segments: DashboardWheelSegment[]
): number | null {
  const dx = clientX - centerX;
  const dy = clientY - centerY;
  const dist = Math.hypot(dx, dy);

  // Only select segment when pointer is on the outer ring band (not exact center hub)
  if (dist < wheelRadiusPx * 0.42 || dist > wheelRadiusPx * 1.08) {
    return null;
  }

  const rawDeg = (Math.atan2(dy, dx) * 180) / Math.PI + 90;
  const angle = ((rawDeg % 360) + 360) % 360;

  const idx = segments.findIndex(
    (seg) => angle >= seg.startAngle - 3 && angle <= seg.endAngle + 3
  );
  return idx >= 0 ? idx : 0;
}
