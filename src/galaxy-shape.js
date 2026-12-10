export function sampleSpiralOverview(galaxy, index, random) {
  const barred = galaxy.shape === 'barred';
  const milkyWay = galaxy.id === 'milky_way';
  const scatter = () => random() + random() - 1;
  if (barred && random() < 0.13) {
    return { position: [scatter() * 575, scatter() * 65, scatter() * 145], intensity: 0.85 };
  }

  const innerRadius = barred ? 435 : 170;
  const radius = innerRadius + (2300 - innerRadius) * Math.pow(random(), 1.05);
  const fraction = radius / 2300;
  const interarm = random() < 0.15;
  const armCount = milkyWay ? 4 : barred ? 2 : Math.max(2, galaxy.armCount);
  const arm = index % armCount;
  const turn = milkyWay || barred ? 1.65 : 1.35;
  const angle = interarm ? random() * Math.PI * 2
    : (arm + 0.5 * Number(!barred)) * Math.PI * 2 / armCount
      + turn * Math.log(radius / innerRadius) + scatter() * (0.11 + 0.2 * fraction);
  const intensity = interarm ? 0.17 : milkyWay && arm % 2 ? 0.46 : 0.95;
  return {
    position: [Math.cos(angle) * radius, scatter() * 83, Math.sin(angle) * radius],
    intensity: intensity * (1 - 0.55 * fraction ** 2)
  };
}

export function sampleGalaxy(shape, armCount, density, random) {
  const tau = 2 * Math.PI;
  const angle = random() * tau;
  const h = random() * 2 - 1;
  const flatRadius = Math.sqrt(1 - h * h);

  switch (shape) {
    case 'elliptical':
    case 'dwarf': {
      const radius = (shape === 'dwarf' ? 1050 : 1960) * Math.pow(random(), 1.5);
      return [Math.cos(angle) * flatRadius * radius, h * radius * 0.62, Math.sin(angle) * flatRadius * radius * 0.73];
    }
    case 'ring': {
      const radius = (random() < 0.15 ? 510 : 1470) + (random() + random() - 1) * 330;
      return [Math.cos(angle) * radius, h * 130, Math.sin(angle) * radius * 0.84];
    }
    case 'pair': {
      const secondary = random() < 0.43;
      const radius = Math.pow(random(), 1.55) * (secondary ? 990 : 1330);
      return [
        Math.cos(angle) * radius + (secondary ? 570 : -490),
        h * (64 + radius * 0.2),
        Math.sin(angle) * radius * 0.68 + (secondary ? -390 : 260)
      ];
    }
    case 'irregular': {
      const clump = Math.floor(random() * 5) * tau / 5;
      const radius = 620 + random() * 570;
      const scatter = 105 + random() * 680;
      return [
        Math.cos(clump) * radius + Math.cos(angle) * scatter,
        Math.cos(clump * 2) * 215 + h * scatter * 0.72,
        Math.sin(clump) * radius + Math.sin(angle) * scatter
      ];
    }
    case 'lenticular': {
      const radius = 2100 * Math.pow(random(), 1.15);
      return [Math.cos(angle) * radius, h * (42 + 440 * Math.exp(-radius / 350)), Math.sin(angle) * radius * 0.86];
    }
    default: {
      const radius = 120 + 2180 * Math.pow(random(), 0.72);
      if (shape === 'barred' && random() < 0.17) {
        return [(random() - 0.5) * 1320, h * 75, (random() - 0.5) * 230];
      }
      const arm = density % armCount;
      const turn = arm * tau / armCount + radius * 0.0024 + (random() - 0.5) * (0.35 + radius / 2800);
      return [Math.cos(turn) * radius, h * (95 - radius / 55), Math.sin(turn) * radius];
    }
  }
}
