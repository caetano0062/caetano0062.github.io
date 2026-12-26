// Desenho da galáxia em WebGL, sem bibliotecas.
const RUIDO = `
float h3(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float ruido(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*f*(f*(f*6.-15.)+10.);
 return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),
 mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fbm(vec3 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*ruido(p);p=p*2.03+vec3(1.7,9.2,3.1);a*=.5;}return s;}`;

const TELA_V = `attribute vec2 a;varying vec2 v;void main(){v=a;gl_Position=vec4(a,0,1);}`;
const NUVEM_F = `precision highp float;varying vec2 v;
uniform float t,asp,tanF,zoom,forca,nucleo,aurora;uniform vec3 violeta,lilas,areia,fundo,nuc1,nuc2;uniform vec2 desvio,centro,mouse;uniform mat3 giro;uniform vec3 olho;uniform vec4 ondas[4];uniform vec3 nova;
${RUIDO}
void main(){
 vec2 n=v-desvio;
 vec3 dir=normalize(giro*vec3(n.x*asp*tanF,n.y*tanF,-1.));
 vec2 dm=(v-mouse)*vec2(asp,1.);float perto=exp(-dot(dm,dm)*9.)*forca;
 vec2 emp=dm*perto*.07+vec2(-dm.y,dm.x)*perto*.07;
 float brilhoOnda=0.;
 for(int i=0;i<4;i++){float id=t-ondas[i].z;if(id>0.&&id<4.){vec2 d=(v-ondas[i].xy)*vec2(asp,1.);float r=length(d);
  float a=exp(-pow((r-id*.62)*6.,2.))*exp(-id*1.1);emp+=normalize(d+1e-4)*a*.10;brilhoOnda+=a;}}
 dir+=giro*vec3(-emp,0.);
 vec3 p=dir*2.3+olho*.1+vec3(0.,t*.012,t*.02);
 vec3 q=vec3(fbm(p),fbm(p+vec3(5.2,1.3,2.8)),fbm(p+vec3(9.1,4.4,7.7)));
 float f=fbm(p*1.25+q*2.1+t*.018);
 float fio=fbm(p*3.1+q*1.6-t*.012);
 float nuvem=smoothstep(.34,.68,f*.78+fio*.22);
 float buraco=smoothstep(.47,.64,fbm(p*1.7+q.zxy*1.5+31.));
 vec2 c=(v-centro)*vec2(asp,1.)/zoom;vec2 nuc=c*vec2(1.,1.7);c.y-=.13;
 float m=exp(-dot(c*vec2(.82,1.12),c*vec2(.82,1.12))*.95);
 vec3 cor=mix(violeta*.45,lilas,nuvem);
 cor=mix(cor,areia,smoothstep(.50,.66,q.x)*nuvem*smoothstep(-.35,.45,c.y)*.85);
 cor*=.22+nuvem*1.05;cor*=1.-buraco*.88;
 vec3 s=fundo*(.5+f*.7)+cor*m*1.12;
 s+=violeta*exp(-dot(c,c)*5.)*.42;
 s+=(nuc1*exp(-dot(nuc,nuc)*34.)*.62+nuc2*exp(-dot(nuc,nuc)*7.)*.26)*nucleo;
 s+=lilas*(perto*.09+brilhoOnda*.30)*(.3+nuvem);
 vec2 dn=(v-nova.xy)*vec2(asp,1.);s+=mix(lilas,vec3(1.,.72,.42),.45)*nova.z*.6*exp(-dot(dn,dn)*7.)*(.25+nuvem);
 if(aurora>.01){ // cortinas de luz: seguem o giro do céu e ficam no alto da tela
  vec3 d=dir*3.2;float dobra=fbm(vec3(d.x,d.z,t*.03))*2.2;
  float fita=fbm(vec3(d.x*2.6+dobra,d.z*2.6-dobra,t*.045)),raio=fbm(vec3(d.x*13.+dobra*3.,d.z*13.,t*.09));
  float faixa=smoothstep(.40,.66,fita)*(.45+raio*1.1);float h=v.y-dobra*.22+.25;
  s+=aurora*faixa*smoothstep(-.35,.22,h)*smoothstep(1.35,.25,h)*mix(vec3(.10,.56,.40),vec3(.30,.20,.60),smoothstep(.05,.85,h))*(1.-buraco*.45);}
 s*=1.-smoothstep(.75,1.9,length(v*vec2(min(asp,1.2),1.)))*.75;
 s=max(s,0.);s=s/(1.+s*.75);
 gl_FragColor=vec4(sqrt(s),1.);}`;
const COPIA_F = `precision highp float;varying vec2 v;uniform sampler2D tex;uniform float t,alfa;
float g(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233))+t)*43758.5453);}
void main(){vec3 c=texture2D(tex,v*.5+.5).rgb;c*=c;c+=(g(gl_FragCoord.xy)-.5)/110.;gl_FragColor=vec4(c*alfa,alfa);}`;

const GRAO_V = `precision highp float;
attribute vec4 orb;attribute vec3 cor;attribute vec2 tam;attribute vec2 ini;attribute vec3 iniCor;
uniform mat4 vp;uniform float t,spin,asp,px,intro,forca,dpr,tinge;uniform vec3 gF,gM,gQ;uniform vec2 mouse;uniform vec4 ondas[4];varying vec4 vc;
vec3 matiz(vec3 c){float q=c.r-c.b;vec3 n=q<0.?mix(gM,gF,min(1.,-q*2.4)):mix(gM,gQ,min(1.,q*2.4));return mix(c,n*max(c.r,max(c.g,c.b)),tinge);}
void main(){
 float s=tam.y,an=orb.y+spin*orb.w;vec3 p=vec3(cos(an)*orb.x,orb.z,sin(an)*orb.x);
 p.y+=sin(t*.7+s*40.)*.018;float luz=0.;
 vec4 c=vp*vec4(p,1.);
 if(c.w<.12){gl_Position=vec4(3.,3.,0.,1.);gl_PointSize=0.;vc=vec4(0.);return;}
 vec2 n=c.xy/c.w;
 for(int i=0;i<4;i++){float id=t-ondas[i].z;if(id>0.&&id<4.){vec2 d=(n-ondas[i].xy)*vec2(asp,1.);float r=length(d);
  float a=exp(-pow((r-id*.62)*8.,2.))*exp(-id*.9);luz+=a;n+=normalize(d+1e-4)/vec2(asp,1.)*a*.075;}}
 vec2 d=(n-mouse)*vec2(asp,1.);float f=exp(-dot(d,d)*32.)*forca;
 n+=(normalize(d+1e-4)*.026+vec2(-d.y,d.x)*.12)/vec2(asp,1.)*f;luz+=f*.7;
 float e=clamp(intro*1.7-fract(s*7.31)*.7,0.,1.);e=e*e*e*(e*(e*6.-15.)+10.);
 float meio=sin(e*3.14159);
 vec2 vento=vec2(sin(s*91.+ini.y*4.),cos(s*57.+ini.x*4.))*meio*.28;
 gl_Position=vec4(mix(ini,n,e)+vento,0.,1.);
 float pisca=.72+.28*sin(t*(1.+fract(s*13.)*2.5)+s*80.);
 float tl=clamp(tam.x*px/c.w,.9*dpr,26.*dpr);
 gl_PointSize=mix(1.9*dpr,tl,e)*(1.+luz*.7);
 float a=pisca*smoothstep(.12,.9,c.w)*min(1.,.45+tam.x*px/c.w*.45);
 vc=vec4(matiz(mix(iniCor,cor*(1.+luz*1.4),e)),mix(.95,a,e));}`;
const PONTO_F = `precision mediump float;varying vec4 vc;void main(){float d=length(gl_PointCoord-.5)*2.;
 float a=smoothstep(1.,.15,d);gl_FragColor=vec4(vc.rgb*vc.a*a,0.);}`;
const ASTRO_V = `attribute vec4 pos;attribute vec4 cor;uniform mat4 vp;varying vec4 vc;
void main(){gl_Position=vp*vec4(pos.xyz,1.);gl_PointSize=pos.w;vc=cor;}`;
const ASTRO_F = `precision mediump float;varying vec4 vc;void main(){vec2 p=(gl_PointCoord-.5)*2.;float d=length(p);
 float n=smoothstep(.17,.09,d);float h=pow(max(0.,1.-d),3.2)*.6;
 float r=max(0.,1.-abs(p.x)*24.)*max(0.,1.-abs(p.y)*1.15)+max(0.,1.-abs(p.y)*24.)*max(0.,1.-abs(p.x)*1.15);
 gl_FragColor=vec4((vc.rgb*(h+r*.22)+mix(vc.rgb,vec3(1.),.72)*n)*vc.a,0.);}`;
const LINHA_V = `attribute vec3 pos;attribute float u;attribute vec4 cor;uniform mat4 vp;varying vec4 vc;varying float vu;
void main(){gl_Position=vp*vec4(pos,1.);vc=cor;vu=u;}`;
// u: 0..1 ao longo da linha; valor negativo desliga o pulso.
const LINHA_F = `precision mediump float;varying vec4 vc;varying float vu;uniform float t,cresce;
void main(){float a=1.;if(vu>=0.){if(vu>cresce)discard;float k=fract(vu-t*.45);a=.5+1.6*exp(-pow((k-.5)*13.,2.))+.5*(1.-vu);}
 gl_FragColor=vec4(vc.rgb*vc.a*a,0.);}`;

export function criarMotor(canvas) {
  const gl = canvas.getContext('webgl', { alpha: true, antialias: true, premultipliedAlpha: true, powerPreference: 'high-performance' });
  if (!gl) return null;

  const programa = (vs, fs) => {
    const p = gl.createProgram();
    [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]].forEach(([tipo, fonte]) => {
      const s = gl.createShader(tipo); gl.shaderSource(s, fonte); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
      gl.attachShader(p, s);
    });
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    const u = {}, a = {};
    for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) {
      const n = gl.getActiveUniform(p, i).name; u[n.replace('[0]', '')] = gl.getUniformLocation(p, n);
    }
    for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_ATTRIBUTES); i++) {
      const n = gl.getActiveAttrib(p, i).name; a[n] = gl.getAttribLocation(p, n);
    }
    return { p, u, a };
  };
  const pNuvem = programa(TELA_V, NUVEM_F), pCopia = programa(TELA_V, COPIA_F),
    pGrao = programa(GRAO_V, PONTO_F), pAstro = programa(ASTRO_V, ASTRO_F),
    pFaisca = programa(ASTRO_V, PONTO_F), pLinha = programa(LINHA_V, LINHA_F);

  const buf = (dados, uso = gl.STATIC_DRAW) => {
    const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b);
    if (dados) gl.bufferData(gl.ARRAY_BUFFER, dados, uso); return b;
  };
  const ligar = (loc, b, n, passo = 0, ini = 0) => {
    if (loc === undefined || loc < 0) return;
    gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, n, gl.FLOAT, false, passo * 4, ini * 4);
  };
  const usar = (p) => { for (let i = 0; i < 8; i++) gl.disableVertexAttribArray(i); gl.useProgram(p.p); };

  const bTela = buf(new Float32Array([-1, -1, 3, -1, -1, 3]));
  const bDin = buf(null);
  const tex = gl.createTexture(), fbo = gl.createFramebuffer();
  let nw = 1, nh = 1, total = 0, bOrb, bCor, bTam, bIni, bIniCor;

  return {
    gl,
    tamanho(w, h) {
      canvas.width = w; canvas.height = h;
      const k = Math.min(1, 460 / Math.min(w, h), 820 / Math.max(w, h));
      nw = Math.max(2, Math.round(w * k)); nh = Math.max(2, Math.round(h * k));
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, nw, nh, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    },
    graos(g) { total = g.n; bOrb = buf(g.orb); bCor = buf(g.cor); bTam = buf(g.tam); bIni = buf(g.ini); bIniCor = buf(g.iniCor); },
    inicio(ini, cor) {
      gl.bindBuffer(gl.ARRAY_BUFFER, bIni); gl.bufferData(gl.ARRAY_BUFFER, ini, gl.STATIC_DRAW);
      gl.bindBuffer(gl.ARRAY_BUFFER, bIniCor); gl.bufferData(gl.ARRAY_BUFFER, cor, gl.STATIC_DRAW);
    },
    nuvem(q) {
      gl.disable(gl.BLEND); gl.bindFramebuffer(gl.FRAMEBUFFER, fbo); gl.viewport(0, 0, nw, nh);
      usar(pNuvem); const u = pNuvem.u; ligar(pNuvem.a.a, bTela, 2);
      gl.uniform1f(u.t, q.t); gl.uniform1f(u.asp, q.asp); gl.uniform1f(u.tanF, q.tanF); gl.uniform1f(u.zoom, q.zoom);
      gl.uniform1f(u.forca, q.forca); gl.uniform1f(u.nucleo, q.nucleo); gl.uniform1f(u.aurora, q.pal.aurora[0]); ['violeta', 'lilas', 'areia', 'fundo', 'nuc1', 'nuc2'].forEach((n) => gl.uniform3fv(u[n], q.pal[n])); gl.uniform2fv(u.desvio, q.desvio); gl.uniform2fv(u.centro, q.centro);
      gl.uniform2fv(u.mouse, q.mouse); gl.uniformMatrix3fv(u.giro, false, q.giro); gl.uniform3fv(u.olho, q.olho);
      gl.uniform4fv(u.ondas, q.ondas); gl.uniform3fv(u.nova, q.nova);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
      usar(pCopia); ligar(pCopia.a.a, bTela, 2); gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.uniform1f(pCopia.u.t, q.t % 10); gl.uniform1f(pCopia.u.alfa, q.alfa); gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);
    },
    poeira(q) {
      usar(pGrao); const { u, a } = pGrao;
      ligar(a.orb, bOrb, 4); ligar(a.cor, bCor, 3); ligar(a.tam, bTam, 2); ligar(a.ini, bIni, 2); ligar(a.iniCor, bIniCor, 3);
      gl.uniformMatrix4fv(u.vp, false, q.vp); gl.uniform1f(u.t, q.t); gl.uniform1f(u.spin, q.spin); gl.uniform1f(u.asp, q.asp);
      gl.uniform1f(u.px, q.px); gl.uniform1f(u.intro, q.intro); gl.uniform1f(u.forca, q.forca); gl.uniform1f(u.dpr, q.dpr);
      gl.uniform1f(u.tinge, q.pal.tinge[0]); ['gF', 'gM', 'gQ'].forEach((n) => gl.uniform3fv(u[n], q.pal[n]));
      gl.uniform2fv(u.mouse, q.mouse); gl.uniform4fv(u.ondas, q.ondas);
      gl.drawArrays(gl.POINTS, 0, Math.round(total * q.fracao));
    },
    // dados: x,y,z,tamanho,r,g,b,a
    pontos(dados, n, vp, estrela) {
      if (!n) return;
      const p = estrela ? pAstro : pFaisca; usar(p);
      gl.bindBuffer(gl.ARRAY_BUFFER, bDin); gl.bufferData(gl.ARRAY_BUFFER, dados.subarray(0, n * 8), gl.DYNAMIC_DRAW);
      ligar(p.a.pos, bDin, 4, 8, 0); ligar(p.a.cor, bDin, 4, 8, 4);
      gl.uniformMatrix4fv(p.u.vp, false, vp); gl.drawArrays(gl.POINTS, 0, n);
    },
    // dados: x,y,z,u,r,g,b,a
    linhas(dados, n, vp, t, cresce) {
      if (!n) return;
      usar(pLinha); gl.bindBuffer(gl.ARRAY_BUFFER, bDin); gl.bufferData(gl.ARRAY_BUFFER, dados.subarray(0, n * 8), gl.DYNAMIC_DRAW);
      ligar(pLinha.a.pos, bDin, 3, 8, 0); ligar(pLinha.a.u, bDin, 1, 8, 3); ligar(pLinha.a.cor, bDin, 4, 8, 4);
      gl.uniformMatrix4fv(pLinha.u.vp, false, vp); gl.uniform1f(pLinha.u.t, t); gl.uniform1f(pLinha.u.cresce, cresce);
      gl.drawArrays(gl.LINES, 0, n);
    },
  };
}
