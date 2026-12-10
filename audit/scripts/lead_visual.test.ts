import { describe, it } from 'vitest';
import { PRESET_WORKPIECES, sampleCylindricalSurface } from '@/core/metrology';
describe('visual exaggeration', () => {
  it('compute geometry extremes at gain 35', () => {
    for (const id of Object.keys(PRESET_WORKPIECES)) {
      const s = PRESET_WORKPIECES[id];
      let minR=Infinity,maxR=-Infinity;
      for(let i=0;i<360;i++) for(let j=0;j<=20;j++){
        const p = sampleCylindricalSurface(s, i/360*Math.PI*2, j/20, true);
        minR=Math.min(minR,p.datumRadiusMm); maxR=Math.max(maxR,p.datumRadiusMm);
      }
      const nomR=s.nominalDiameterMm/2;
      const gain=35;
      const vMin=nomR+(minR-nomR)*gain, vMax=nomR+(maxR-nomR)*gain;
      console.log(`${id}: nomD=${s.nominalDiameterMm} trueR=[${minR.toFixed(4)}, ${maxR.toFixed(4)}] dev=${((maxR-minR)*1000).toFixed(1)}um`);
      console.log(`   at 35x: visualR=[${vMin.toFixed(2)}, ${vMax.toFixed(2)}] => visual D=[${(vMin*2).toFixed(2)}, ${(vMax*2).toFixed(2)}] mm  (真实 Ø${s.nominalDiameterMm})`);
      console.log(`   visualGain=1 时: [${minR.toFixed(4)}, ${maxR.toFixed(4)}] 即偏差 ${((maxR-minR)).toFixed(4)}mm 在 3D 里不可见`);
    }
  });
});
