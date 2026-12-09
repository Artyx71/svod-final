export function layerMaterials(object) {
  return Array.isArray(object.material) ? object.material : [object.material];
}

export function configureMesh(object, renderer) {
  if (!object.isMesh) return;
  const materials = layerMaterials(object);
  const solid = materials.every(material => !material.transparent && !material.transmission);
  object.castShadow = solid;
  // Flat roof bevels produce self-shadow on the open roof with the evening key light.
  const roof = object.userData.name?.startsWith('Flat roof slab');
  object.receiveShadow = solid && !roof;
  const anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  for (const material of materials) {
    for (const key of ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'aoMap', 'bumpMap']) {
      const texture = material[key];
      if (!texture || texture.anisotropy >= anisotropy) continue;
      texture.anisotropy = anisotropy;
      texture.needsUpdate = true;
    }
  }
}

export function versionedModel(file) {
  return `/models/${file}?v=${file.startsWith('catalog-') ? 42 : 40}`;
}
