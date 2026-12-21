function heritage(b, k, w, h, D, u) {
  if (D > 78) return false;
  if (b.i === 45571520 && k === 15 && epoch >= 5) {
    const v = w * 0.5,
      ww = 7.65;
    panel(0, -2, 0.052, w, h + 2.01, 0xdac6a8, 9);
    let y = 6.01,
      r = ww * 0.5;
    panel(-0.7, -0.51, 0.07, ww, y + 0.51, 0x231e19);
    arch(-0.7, y, 0.13, ww, 4.52, 0.34, stone, 9, true, 0x292522);
    for (let j = 0; j < 5; j++) {
      let x = ww + j * 0.45;
      arch(-0.7, y, 0.24 + j * 0.092, x, 4.52 + j * 0.253, 0.22, j % 2 ? 0xc0ad95 : stone, 9, true);
      for (let s of [-1, 1]) {
        let X = -0.7 + (s * (x + 0.22)) / 2;
        beam([X, -0.51, 0.24 + j * 0.092], [X, y, 0.24 + j * 0.092], 0.127, j % 2 ? 0xcab9a5 : stone, 8);
        box(X, y - 0.31, 0.25 + j * 0.092, 0.38, 0.31, 0.41, stone, 9);
      }
    }
    for (let s of [-1, 1]) {
      let x = s * (v - 1.11);
      box(x, -1, 0.27, 2.13, h * 0.74, 1.67, stone, 9);
      for (let q of [1.01, 4.83, 11.88, h * 0.74 - 0.92]) box(x, q, 0.37, 2.39, 0.24, 1.83, stone, 9);
      if (h > 14) goth(s * 3.13, 13.07, 0.23, 2.33, 5.87);
    }
    box(0, 12.53, 0.1, w, 0.34, 0.63, stone, 9);
    for(let i of [-1,1]){
      let X=-.7+i*1.73;
      door(X,2.36,4.43,true,0x51382b,.16);
      if(D<45){
        stonePortal(X,0,.37,2.54,3.34);
        for(let l=0;l<3;l++)arch(X,3.16,.41+l*.086,2.43+l*.31,1.81+l*.15,.109,0xd4bea1,9,true);
      }
    }
    if(D<52){
      for(const s of [-1,1])for(let i=0;i<4;i++){
        const X=-.7+s*(3.92+.19*i);
        form(X,.88-.139*i,[[0,.221],[.39,.221],[.51,.166],[.68,.17],[.78,.106],[5.62,.106],[5.71,.159],[5.87,.174],[5.94,.214],[6.02,.216]],0xe9d4b8,9,9);
      }
      box(-.7,5.91,.37,9.71,.173,.795,0xc0ad95,9);
      for(let k=-3;k<=3;k++){
        let cx=-.7+k*1.048;
        arch(cx,6.42,.234,.92,.744,.094,0xc9ae8a,9,true,0x483a2d);
        for(let j of [-1,1])box(cx+.49*j,6.03,.256,.096,.426,.188,0xc9ae8a,9);
      }
    }
    return true;
  }
  if (b.i === 41575218 && k === 3 && epoch >= 5) {
    panel(0, -0.8, 0.079, w, h + 0.84, 0xddc8a9, 4);
    panel(0, -0.8, 0.108, w, 4.71, 0xb8a891, 7);
    for (let i = 0; i < 8; i++) {
      let x = w * (i / 7 - 0.5);
      box(x, 3.83, 0.14, 0.181, h - 3.8, 0.22, 0x593922, 6);
      if (i < 7) {
        if (i % 3) windowF(x + w / 14, 4.69, 0.13, 1.14, 1.46, wood, wood, 1);
        else beam([x, 3.98, 0.156], [x + w / 7, 7.23, 0.156], 0.092, wood, 4);
        windowF(x + w / 14, 8.52, 0.13, 1.31, 1.4, wood, wood, 1);
      }
    }
    for (let y of [3.82, 7.58, h - 0.23]) box(0, y, 0.251, w, 0.245, 0.47, 0x634832, 6);
    door(1.43, 4.82, 3.74, false, 0x594a35, 0.19);
    for (let s of [-1, 1]) windowF(s * 5.26, 1.09, 0.221, 1.47, 1.55, wood, wood, 1);
    box(0, h - 0.19, 0.28, w, 0.19, 1.67, wood, 6);
    return true;
  }
  if (b.i == 553556829 && u && epoch >= 7) {
    panel(0, -1, 0.11, w, h + 1, 0xcac1ab, 16);
    panel(0, -1, 0.142, w, 4.9, 0xc4b49f, 7);
    for (let i = 0; i < 3; i++) {
      let x = w * (0.5 - (i + 0.55) / 3.12);
      if (i == 1) door(x, 1.56, 2.92, false, wood, 0.21);
      else windowF(x, 1.11, 0.16, 1.21, 1.24, wood, wood, 1);
      for (let j = 4; j < h - 1.5; j += 2.99) windowF(x, j, 0.21, 1.19, 2.03, wood, wood, 1, j < 6);
    }
    for (let x of [-w * 0.31, 0.11 * w]) arch(x, 3.01, 0.26, 1.27, 0.68, 0.119, stone, 9, true);
    box(0, h - 0.13, 0.34, w, 0.17, 1.2, wood, 6);
    return true;
  }
  if ([41718477, 41718428].includes(b.i) && epoch >= 7 && w > 7) {
    let n = Math.round(w / 3.62),
      step = w / n;
    panel(0, -2, 0.04, w, h + 2, 0xe3d3bd, 9);
    for (let j = 0; j < n; j++) {
      let x = (j + 0.5) * step - w / 2;
      panel(x, -0.25, 0.09, step - 0.41, 3.17, 0x413831);
      arch(x, 2.91, 0.127, step - 0.41, 1.45, 0.21, stone, 9, false, 0x433730);
      for (let y = 5.1; y < h - 1.78; y += 3)
        windowF(x, y, 0.191, 1.48, 2.18, wood, wood, D < 38 ? 1 : 0, true);
    }
    return true;
  }
  return false;
}
