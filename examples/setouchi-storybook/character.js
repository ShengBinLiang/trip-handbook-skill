const spinAt=(n,o,t)=>`<i style="${box(n,o)};animation:spin ${t}s linear infinite">${im(n)}</i>`;
const mill=()=>`<i style="${box('cMill',at(960))}">${im('cMill')}</i>${spinAt('cSails',at(960),16)}`;
const bike=()=>`<i class="sail" style="--a:-700;--b:700;--t:15s;--dl:-6.4s"><i class="row">${spinAt('dWheel',at(960),4.9)}${spinAt('dWheel',at(960,1,336),4.9)}<i style="${box('dBike',at(960))}">${im('dBike')}</i></i></i>`;
