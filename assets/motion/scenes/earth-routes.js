(() => {
  'use strict';
  const canvas = document.getElementById('routes');
  const g = canvas.getContext('2d');
  const radians = Math.PI / 180;
  const hubs = {
    paris: [48.86, 2.35],
    london: [51.51, -0.13],
    newYork: [40.71, -74.0],
    montreal: [45.5, -73.57],
    mexico: [19.43, -99.13],
    saoPaulo: [-23.55, -46.63],
    lisbon: [38.72, -9.14],
    casablanca: [33.57, -7.59],
    lagos: [6.52, 3.38],
    nairobi: [-1.29, 36.82],
    johannesburg: [-26.2, 28.04],
    dubai: [25.2, 55.27],
    mumbai: [19.08, 72.88],
    delhi: [28.61, 77.21],
    singapore: [1.35, 103.82],
    hongKong: [22.32, 114.17],
    tokyo: [35.68, 139.69],
    seoul: [37.56, 126.98],
    sydney: [-33.87, 151.21],
    sanFrancisco: [37.77, -122.42],
    bogota: [4.71, -74.07],
    buenosAires: [-34.6, -58.38],
    berlin: [52.52, 13.41],
    shanghai: [31.23, 121.47],
  };
  const routes = [
    ['paris', 'newYork'],
    ['london', 'montreal'],
    ['paris', 'berlin'],
    ['paris', 'casablanca'],
    ['lisbon', 'lagos'],
    ['casablanca', 'dubai'],
    ['lagos', 'nairobi'],
    ['nairobi', 'johannesburg'],
    ['dubai', 'mumbai'],
    ['delhi', 'shanghai'],
    ['mumbai', 'singapore'],
    ['singapore', 'hongKong'],
    ['hongKong', 'tokyo'],
    ['tokyo', 'seoul'],
    ['tokyo', 'sanFrancisco'],
    ['singapore', 'sydney'],
    ['newYork', 'mexico'],
    ['mexico', 'bogota'],
    ['bogota', 'saoPaulo'],
    ['saoPaulo', 'buenosAires'],
    ['saoPaulo', 'lisbon'],
    ['shanghai', 'tokyo'],
    ['hongKong', 'sydney'],
    ['delhi', 'dubai'],
  ];
  function world([lat, lon]) {
    const p = lat * radians,
      t = lon * radians;
    return [Math.cos(p) * Math.sin(t), Math.sin(p), Math.cos(p) * Math.cos(t)];
  }
  const positions = Object.fromEntries(
    Object.entries(hubs).map(([name, value]) => [name, world(value)]),
  );
  const arcs = routes.map(([from, to], index) => {
    const a = positions[from],
      b = positions[to];
    const distance = Math.acos(
      Math.max(
        -1,
        Math.min(
          1,
          a.reduce((sum, v, i) => sum + v * b[i], 0),
        ),
      ),
    );
    const dm = Math.sin(distance);
    const altitude = 0.04 + Math.min(0.2, distance * 0.15);
    const points = Array.from({ length: 36 }, (_, i) => {
      const p = i / 35;
      const ar = Math.sin((1 - p) * distance) / dm,
        br = Math.sin(p * distance) / dm;
      const radius = 1 + Math.sin(Math.PI * p) * altitude;
      return a.map((v, j) => (v * ar + b[j] * br) * radius);
    });
    return {
      points,
      phase: (index * 0.379) % 1,
      speed: 0.12 + (index % 6) * 0.022,
    };
  });

  window.drawEarthRoutes = ({
    w,
    h,
    width,
    height,
    angle,
    tilt,
    time,
    strength,
  }) => {
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
    }
    g.setTransform(width / w, 0, 0, height / h, 0, 0);
    g.clearRect(0, 0, w, h);
    if (!strength) return;
    const spin = angle * 2 * Math.PI,
      ca = Math.cos(spin),
      sa = Math.sin(spin);
    const ct = Math.cos(tilt),
      st = Math.sin(tilt);
    const radius = (Math.min(w, h) * 0.83) / 2;
    const project = ([x, y, z]) => {
      const rx = x * ca - z * sa,
        rz = x * sa + z * ca;
      return [
        w / 2 + rx * radius,
        h / 2 - (y * ct - rz * st) * radius,
        y * st + rz * ct,
      ];
    };
    g.lineCap = 'round';
    g.lineJoin = 'round';
    for (const arc of arcs) {
      const points = arc.points.map(project);
      g.beginPath();
      let previous = null;
      for (const point of points) {
        if (point[2] < 0.018) {
          previous = null;
          continue;
        }
        if (previous) g.lineTo(point[0], point[1]);
        else g.moveTo(point[0], point[1]);
        previous = point;
      }
      g.strokeStyle = `rgba(42,122,245,${strength * 0.24})`;
      g.lineWidth = 3.0;
      g.stroke();
      g.strokeStyle = `rgba(106,202,255,${strength * 0.74})`;
      g.lineWidth = 1.02;
      g.stroke();
      const p = ((time * arc.speed + arc.phase) % 1) * 35;
      const k = Math.floor(p),
        u = p - k,
        a = points[k],
        b = points[k + 1];
      if (!b || a[2] < 0.055 || b[2] < 0.055) continue;
      const x = a[0] + (b[0] - a[0]) * u,
        y = a[1] + (b[1] - a[1]) * u;
      g.beginPath();
      g.arc(x, y, 1.36, 0, 2 * Math.PI);
      g.fillStyle = `rgba(214,246,255,${strength * 0.94})`;
      g.fill();
    }
    for (const hub of Object.values(positions)) {
      const [x, y, z] = project(hub);
      if (z < 0.045) continue;
      g.beginPath();
      g.arc(x, y, 1.8, 0, 2 * Math.PI);
      g.fillStyle = `rgba(128,221,255,${strength * Math.min(0.92, z * 2.7)})`;
      g.fill();
    }
  };
})();
