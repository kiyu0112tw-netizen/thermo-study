/* Presentation only. Does not read/write progress, accounts or answer values. */
(function(root){
"use strict";
const S=String.raw;
const known=new Map();
function add(raw,tex){known.set(raw.trim(),tex)}
const sub={'₀':'0','₁':'1','₂':'2','₃':'3','₄':'4','₅':'5','₆':'6','₇':'7','₈':'8','₉':'9','ₐ':'a','ₑ':'e','ₕ':'h','ₖ':'k','ₗ':'l','ₘ':'m','ₙ':'n','ₒ':'o','ₚ':'p','ᵣ':'r','ₛ':'s','ₜ':'t','ᵤ':'u','ᵥ':'v','ₓ':'x','ᵢ':'i','ⱼ':'j','ᵦ':'b','ᵧ':'y','𝚌':'c','𝒻':'f','꜀':'c','ᴴ':'H','ᶜ':'C','ᴮ':'B','ℓ':'l'};
const sup={'⁰':'0','¹':'1','²':'2','³':'3','⁴':'4','⁵':'5','⁶':'6','⁷':'7','⁸':'8','⁹':'9','⁻':'-','⁺':'+','ᵞ':'\\gamma'};
const greek={α:'alpha',β:'beta',η:'eta',κ:'kappa',χ:'chi',ω:'omega',ψ:'psi',γ:'gamma',δ:'delta',Δ:'Delta',ε:'varepsilon',θ:'theta',λ:'lambda',μ:'mu',ν:'nu',π:'pi',ρ:'rho',σ:'sigma',τ:'tau',φ:'phi',Σ:'sum','∑':'sum','∂':'partial','∫':'int','∞':'infty',ℓ:'ell'};
const subRE=new RegExp('['+Object.keys(sub).filter(x=>x!=='ℓ').join('')+']+','gu');
const supRE=new RegExp('['+Object.keys(sup).join('')+']+','gu');
function plain(x){return x.replace(/\\/g,'\\backslash ').replace(/[{}]/g,'\\$&').replace(/%/g,'\\%').replace(/#/g,'\\#').replace(/&/g,'\\&').replace(/_/g,'\\_').replace(/\$/g,'\\$')}
function base(s){
 return s.replace(/sqrt(?=\()/g,'√').replace(/([\d.]+)[eE]([+-]?\d+)/g,(_,a,b)=>a+'×10^('+Number(b)+')')
 .replace(subRE,m=>'_{'+Array.from(m,k=>sub[k]).join('')+'}')
 .replace(supRE,m=>'^('+Array.from(m,k=>sup[k]).join('')+')')
 .replace(/(?<![A-Za-z])(Vcell|Rsolute|Rsolvent|Hf|Tm|Af|df|tf|D0|Nv|Ev|Ntotal|Cx|Cs|C0|Vf|Vi|Th|Tc|Qh|Qc|Win|Wout)\b/g,m=>({Vcell:'V_{cell}',Rsolute:'R_{solute}',Rsolvent:'R_{solvent}',Hf:'H_{f}',Tm:'T_{m}',Af:'A_f',df:'d_f',tf:'t_f',D0:'D_0',Nv:'N_v',Ev:'E_v',Ntotal:'N_{total}',Cx:'C_x',Cs:'C_s',C0:'C_0',Vf:'V_f',Vi:'V_i',Th:'T_h',Tc:'T_c',Qh:'Q_h',Qc:'Q_c',Win:'W_{in}',Wout:'W_{out}'}[m]||m))
 .replace(/([A-Za-zΔ]+)[(（]?(初|末|總|熱|冷|橫|縱|最大|最小|冰箱|熱泵)[)）]?/g,(_,a,b)=>a+'_{\\text{'+b+'}}')
 .replace(/([A-Za-z])\*\^\(([^)]+)\)/g,'($1*)^($2)')
 .replace(/d\^\(-1\)\/\^\(2\)/g,'d^(-1/2)').replace(/−/g,'-');
}
function splitTop(s,chars){const out=[];let depth=0,bar=false,start=0;for(let i=0;i<s.length;i++){const c=s[i];if(c==='|')bar=!bar;if('([{'.includes(c))depth++;if(')]}'.includes(c))depth--;if(!bar&&!depth&&chars.includes(c)&&i>start&&!(c==='-'&&'eE^=×/+-'.includes(s[i-1]))){out.push(s.slice(start,i),c);start=i+1}}out.push(s.slice(start));return out}
function outer(s){if(!s||!['(','['].includes(s[0]))return null;const end=s[0]==='('?')':']';if(s.at(-1)!==end)return null;let d=0;for(let i=0;i<s.length;i++){if(s[i]===s[0])d++;if(s[i]===end)d--;if(d===0&&i<s.length-1)return null}return s.slice(1,-1)}
function groupEnd(s,i){let end=s[i]==='('?')':s[i]==='['?']':'}',d=1;for(let j=i+1;j<s.length;j++){if(s[j]===s[i])d++;if(s[j]===end)d--;if(!d)return j}return -1}
function expr(str){
 let s=str.trim();if(!s)return '';
 if(/^[=≈<>≤≥]/.test(s))return ({'≈':'\\approx ','≤':'\\le ','≥':'\\ge '}[s[0]]||s[0])+expr(s.slice(1));
 let pieces=splitTop(s,',=≈∝<>+−-');if(pieces.length>1)return pieces.map((p,i)=>i%2?({',':',\\,','≈':'\\approx ','∝':'\\propto '}[p]||p):expr(p)).join('');
 let mul=splitTop(s,'/×÷');if(mul.length>1){let acc=expr(mul[1]==='/'?(outer(mul[0].trim())??mul[0]):mul[0]);for(let i=1;i<mul.length;i+=2){let rhs=mul[i+1].trim();if(mul[i]==='/'){acc='\\frac{'+acc+'}{'+expr(outer(rhs)??rhs)+'}'}else acc+=(mul[i]==='×'?'\\times ':'\\div ')+expr(rhs)}return acc}
 let out='';
 for(let i=0;i<s.length;){let c=s[i],tail=s.slice(i);
  if(c==='\\'){const m=tail.match(/^\\[A-Za-z]+/);if(m){out+=m[0]+' ';i+=m[0].length;continue}}
  if(c==='^'||c==='_'){let j=i+1;while(s[j]===' ')j++;let end='([{'.includes(s[j])?groupEnd(s,j):-1;let value;if(end>=0){value=s.slice(j+1,end);i=end+1}else{const m=s.slice(j).match(/^[+-]?(?:\d+(?:\.\d+)?|[A-Za-zα-ωΑ-Ω*])/);value=m?m[0]:s[j]||'';i=j+value.length}out+=c+'{'+(c==='_'?value:expr(value))+'}';continue}
  if(c==='√'){let j=i+1;while(s[j]===' ')j++;const end='(['.includes(s[j])?groupEnd(s,j):-1;const m=s.slice(j).match(/^(?:\d+(?:\.\d+)?|[A-Za-zα-ωΑ-Ω]+)(?:_\{[^}]+\})?/);const v=end>=0?s.slice(j+1,end):m?m[0]:s[j]||'';out+='\\sqrt{'+expr(v)+'}';i=end>=0?end+1:j+v.length;continue}
  if(c==='('||c==='['){let end=groupEnd(s,i);if(end>=0){out+='\\left'+c+expr(s.slice(i+1,end))+'\\right'+s[end];i=end+1;continue}}
  const fn=tail.match(/^(?:arcsin|arccos|arctan|sin|cos|tan|ln|log|exp|erf)(?![a-z])/);
  if(fn){out+=(fn[0]==='erf'?'\\operatorname{erf}':'\\'+fn[0])+' ';i+=fn[0].length;continue}
  const unit=tail.match(/^(?:kJ|MPa|GPa|kPa|mol|atoms|sites|vacancies|kg|cm|mm|nm|eV|mL|Pa|Hz|Mg|J|K|W|L|g|s)(?![A-Za-z])/);
  if(unit&&i>0&&/\s/.test(s[i-1])&&/\d|\)/.test(s.slice(0,i).trim().at(-1)||'')){out+='\\,\\mathrm{'+unit[0]+'}';i+=unit[0].length;continue}
  if(/[\u3400-\u9fff]/.test(c)){const m=tail.match(/^[\u3400-\u9fff]+/)[0];out+='\\text{'+m+'}';i+=m.length;continue}
  const symbols={'×':'\\times ','·':'\\cdot ','÷':'\\div ','→':'\\to ','≤':'\\le ','≥':'\\ge ','≠':'\\ne ','°':'^{\\circ}','%':'\\%','≈':'\\approx ','∝':'\\propto ','±':'\\pm ','*':'^{*}','∥':'\\parallel ','⊥':'\\perp ','⟨':'\\langle ','⟩':'\\rangle '};
  out+=greek[c]?'\\'+greek[c]+' ':symbols[c]||c;i++;
 }
 return out;
}
const unitEnd=/(\s+)(°C|°|(?:[kMGT]?Pa|kJ|J|W|K|kg|g|cm|mm|nm|m|s|mol|eV|Hz|L|mL|atoms|sites|vacancies)(?:[²³⁴⁻¹\d]*)(?:(?:\/|·|\s+)(?:\(?[A-Za-z]+[²³⁴⁻¹\d]*(?:·[A-Za-z]+[²³⁴⁻¹\d]*)*\)?))*)$/u;
function units(s){return base(s).replace(/([A-Za-z]+)(?![A-Za-z])/g,'\\mathrm{$1}').replace(/°/g,'^{\\circ}').replace(/\^\(([^)]+)\)/g,'^{$1}').replace(/·/g,'\\cdot ').replace(/ /g,'\\,')}
function convert(raw,aligned=false){
 raw=raw.trim();if(known.has(raw))return known.get(raw);
 // Units after numeric values must not be swallowed by the fraction denominator.
 let u=raw.match(unitEnd),suffix='';if(u&&/\d|\)|[⁰¹²³⁴⁵⁶⁷⁸⁹]/.test(raw.slice(0,u.index).trim().at(-1)||'')){suffix='\\,'+units(u[2]);raw=raw.slice(0,u.index)}
 if(/^(?:kJ|J|W|K|kg|g|cm|mm|nm|m|s|mol|eV|Hz|L|mL|MPa|GPa|Pa|kPa)(?:[²³⁴⁻¹]*)(?:[\/·](?:[A-Za-z]+[²³⁴⁻¹]*|\([A-Za-z·]+\)))*$/.test(raw))return units(raw);
 let s=base(raw);let p=splitTop(s,'=≈');if(aligned&&p.length>=5){return '\\begin{aligned}'+expr(p[0])+'&'+p[1]+expr(p[2])+p.slice(3).reduce((a,v,i)=>a+(i%2?expr(v):'\\\\&'+(v==='≈'?'\\approx ':v)),'')+suffix+'\\end{aligned}'}
 return expr(s)+suffix;
}
// Source formula cards have explicit TeX definitions, including ambiguous implicit multiplication.
const explicit=[
S`\rho=\frac{m}{V}`,S`\frac{\sigma}{\rho}`,S`\mathrm{at}\%_i=\frac{\frac{m_i}{M_i}}{\sum_j\frac{m_j}{M_j}}\times100\%`,S`E_n=-\frac{13.6}{n^2}\,\mathrm{eV}`,S`|\Delta E|=h\nu=\frac{hc}{\lambda}`,S`2n^2`,S`F=\frac{|Z_1Z_2|e^2}{4\pi\varepsilon_0r^2}`,
S`\begin{aligned}\mathrm{SC}:\quad a&=2R\\\mathrm{BCC}:\quad a&=\frac{4R}{\sqrt3}\\\mathrm{FCC}:\quad a&=2\sqrt2R\end{aligned}`,S`\mathrm{APF}=\frac{n\frac{4}{3}\pi R^3}{V_{\mathrm{cell}}}`,S`\rho=\frac{nM}{N_Aa^3}`,S`d_{hkl}=\frac{a}{\sqrt{h^2+k^2+l^2}}`,S`n\lambda=2d\sin\theta`,S`\sin^2\theta\propto h^2+k^2+l^2`,S`\rho_p=\frac NA,\quad \rho_l=\frac NL`,S`[U\ V\ W]\to\left[\frac{2U-V}{3},\frac{2V-U}{3},-\frac{U+V}{3},W\right]`,
S`r^*=\frac{2\gamma}{|\Delta G_v|}=\frac{2\gamma T_m}{\Delta H_f\Delta T}`,S`\delta=\frac{|R_{\mathrm{solute}}-R_{\mathrm{solvent}}|}{R_{\mathrm{solvent}}}\times100\%`,S`r=(\sqrt2-1)R\approx0.414R`,S`N_{100}=2^{G-1},\quad N_{100}=N_m\left(\frac M{100}\right)^2`,S`\mathbf b\cdot\mathbf u=0,\quad \hat{\mathbf n}\cdot\mathbf u=0`,S`\Delta G^*=\frac{4\pi}{3}\gamma(r^*)^2=\frac{16\pi\gamma^3}{3\Delta G_v^2}`,
S`N_v=N\exp\left(-\frac{E_v}{kT}\right)`,S`D=D_0\exp\left(-\frac Q{RT}\right)`,S`Q=\frac{R\ln\left(\frac{D_2}{D_1}\right)}{\frac{1}{T_1}-\frac{1}{T_2}}`,S`J=-D\frac{dC}{dx}`,S`\frac{\partial C}{\partial t}=D\frac{\partial^2 C}{\partial x^2}`,S`\frac{C_s-C_x}{C_s-C_0}=\operatorname{erf}\left(\frac{x}{2\sqrt{Dt}}\right)`,S`D=\frac{\ell^2}{6\tau}=\frac{\alpha a^2}{\tau}`,
S`\sigma=\frac{F}{A_0},\quad\varepsilon=\frac{L-L_0}{L_0}`,S`E=\frac{\sigma}{\varepsilon},\quad\nu=-\frac{\varepsilon_{\text{橫}}}{\varepsilon_{\text{縱}}}`,S`\%\mathrm{CW}=\frac{A_0-A_f}{A_0}\times100\%`,S`\sigma_t=\frac FA,\quad\varepsilon_t=\ln\frac L{L_0}`,S`U_r=\frac{\sigma_y\varepsilon_y}{2}=\frac{\sigma_y^2}{2E},\quad U_t=\int\sigma\,d\varepsilon`,S`\tau=\sigma\cos\phi\cos\lambda`,S`\sigma_y=\sigma_0+kd^{-1/2}`,S`\ln\frac{t_1}{t_2}=\frac QR\left(\frac1{T_1}-\frac1{T_2}\right)`,
S`\begin{aligned}\Delta G(r)&=4\pi r^2\gamma+\frac{4\pi r^3}{3}\Delta G_v\\r^*&=\frac{2\gamma T_m}{\Delta H_f\Delta T}\\\Delta G^*&=\frac{4\pi\gamma(r^*)^2}{3}\end{aligned}`,
S`N\approx\frac{\frac43\pi(r^*)^3}{\frac{a^3}{n}}`,S`\delta=\frac{|R_{\mathrm{solute}}-R_{\mathrm{solvent}}|}{R_{\mathrm{solvent}}}\times100\%`,S`N_{100}=N_m\left(\frac M{100}\right)^2,\quad G=1+\log_2 N_{100}`,S`r=0.414R,\quad\mathbf b\cdot\mathbf u=0,\quad\mathbf n\cdot\mathbf u=0`,
S`N_v=NC\exp\left(-\frac{E_v}{kT}\right),\quad N=\frac{\rho N_A}{M}`,
S`\begin{aligned}D&=D_0e^{-\frac{Q}{RT}}\\Q&=\frac{R\ln\left(\frac{D_2}{D_1}\right)}{\frac{1}{T_1}-\frac{1}{T_2}}\\D_0&=D_1e^{\frac{Q}{RT_1}}\end{aligned}`,S`D=\frac{\ell^2}{6\tau}=\frac{\alpha a^2}{\tau}`,S`J=-D\frac{\partial C}{\partial x},\quad\frac{\partial C}{\partial t}=D\frac{\partial^2 C}{\partial x^2}\quad(D\ \text{恆定})`,S`y=\frac{C_s-C_x}{C_s-C_0}=\operatorname{erf}(z),\quad z=\frac{x}{2\sqrt{Dt}}`,S`\%\mathrm{CW}=\frac{t_0-t_f}{t_0}\times100\%`,S`\%\mathrm{CW}=\frac{A_0-A_f}{A_0}\times100\%=\left[1-\left(\frac{d_f}{d_0}\right)^2\right]\times100\%`,S`p_{\text{總}}=1-(1-p_1)(1-p_2)`
];
const thermo=[
S`T(\mathrm K)=t({}^{\circ}\mathrm C)+273.15`,S`Q=mc\Delta T=nC\Delta T`,S`\sum Q=0`,S`H=\frac{kA(T_h-T_c)}L=\frac{\Delta T}{R_{th}}`,S`P_{net}=\varepsilon\sigma A(T^4-T_{surr}^4)`,
S`PV=nRT=Nk_BT`,S`\langle K_{tr}\rangle=\frac{3k_BT}{2},\quad v_{rms}=\sqrt{\frac{3RT}{M}}`,S`Q=mL`,S`\Delta L=\alpha L_0\Delta T,\quad\Delta V=\beta V_0\Delta T`,
S`\Delta U=Q+W_{on}`,S`W_{on}=-\int P\,dV`,S`W_{on}=-nRT\ln\left(\frac{V_f}{V_i}\right)`,S`Q=0,\quad PV^\gamma=\text{常數},\quad TV^{\gamma-1}=\text{常數}`,S`\Delta U=nC_v\Delta T,\quad C_p-C_v=R`,
S`\eta=\frac{W_{out}}{Q_h}=1-\frac{Q_c}{Q_h}`,S`\eta_c=1-\frac{T_c}{T_h}`,S`\mathrm{COP}_{\text{冰箱}}=\frac{Q_c}{W_{in}},\quad\mathrm{COP}_{\text{熱泵}}=\frac{Q_h}{W_{in}}`,S`\Delta S=\int\frac{\delta Q_{rev}}{T}`,S`\eta=1-\frac{1}{r^{\gamma-1}}`
];
const materialKeys=["ρ = m / V","σ / ρ","at%ᵢ = (mᵢ/Mᵢ) / Σ(mⱼ/Mⱼ) × 100%","Eₙ = −13.6/n² eV","|ΔE| = hν = hc/λ","2n²","F = |Z₁Z₂|e²/(4πε₀r²)","SC: a=2R；BCC: a=4R/√3；FCC: a=2√2R","APF = n(4πR³/3)/Vcell","ρ = nM/(Nₐ a³)","dₕₖₗ = a/√(h²+k²+l²)","nλ = 2d sin θ","sin²θ ∝ h²+k²+l²","ρₚ = N/A；ρₗ = N/L","[U V W] → [(2U−V)/3, (2V−U)/3, −(U+V)/3, W]","r* = 2γ/|ΔGᵥ| = 2γTₘ/(ΔHf ΔT)","δ = |Rsolute − Rsolvent|/Rsolvent × 100%","r = (√2−1)R ≈ 0.414R","N₁₀₀ = 2^(G−1)；N₁₀₀ = Nₘ(M/100)²","b·u=0；n̂·u=0","ΔG* = (4π/3)γ(r*)² = 16πγ³/(3ΔGᵥ²)","Nᵥ = N exp(−Eᵥ/kT)","D = D₀ exp(−Q/RT)","Q = R ln(D₂/D₁)/(1/T₁−1/T₂)","J = −D(dC/dx)","∂C/∂t = D ∂²C/∂x²","(Cₛ−Cₓ)/(Cₛ−C₀) = erf[x/(2√Dt)]","D = ℓ²/(6τ) = αa²/τ","σ = F/A₀；ε = (L−L₀)/L₀","E = σ/ε；ν = −ε橫/ε縱","%CW = (A₀−Af)/A₀ ×100%","σₜ=F/A；εₜ=ln(L/L₀)","Uᵣ=σᵧεᵧ/2=σᵧ²/(2E)；Uₜ=∫σdε","τ = σ cos φ cos λ","σᵧ = σ₀ + k d⁻¹/²","ln(t₁/t₂)=Q/R(1/T₁−1/T₂)","ΔG(r)=4πr²γ+(4πr³/3)ΔGᵥ；r*=2γTₘ/(ΔHfΔT)；ΔG*=4πγ(r*)²/3","N ≈ (4πr*³/3)/(a³/n)","δ=|Rsolute−Rsolvent|/Rsolvent×100%","N₁₀₀=Nₘ(M/100)²；G=1+log₂(N₁₀₀)","r=0.414R；b·u=0，n·u=0","Nᵥ=NC exp(−Eᵥ/kT)；N=ρNₐ/M","D=D₀e^(−Q/RT)；Q=R ln(D₂/D₁)/(1/T₁−1/T₂)；D₀=D₁e^(Q/RT₁)","D=ℓ²/(6τ)=αa²/τ","J=−D∂C/∂x；∂C/∂t=D∂²C/∂x²（D 恆定）","y=(Cₛ−Cₓ)/(Cₛ−C₀)=erf(z)；z=x/(2√Dt)","%CW=(t₀−tf)/t₀×100%","%CW=(A₀−Af)/A₀×100%=[1−(df/d₀)²]×100%","p總=1−(1−p₁)(1−p₂)"];
const thermoKeys=["T(K) = t(°C) + 273.15","Q = mcΔT = nCΔT","ΣQ = 0","H = kA(Tₕ − T𝚌)/L = ΔT/Rₜₕ","Pₙₑₜ = εσA(T⁴ − Tₛᵤᵣᵣ⁴)","PV = nRT = NkᵦT","⟨Kₜᵣ⟩ = 3kᵦT/2　　vᵣₘₛ = √(3RT/M)","Q = mL","ΔL = αL₀ΔT　　ΔV = βV₀ΔT","ΔU = Q + Wₒₙ","Wₒₙ = −∫P dV","Wₒₙ = −nRT ln(V𝒻/Vᵢ)","Q = 0　　PVᵞ = 常數　　TVᵞ⁻¹ = 常數","ΔU = nCᵥΔT　　Cₚ − Cᵥ = R","η = Wₒᵤₜ/Qₕ = 1 − Q𝚌/Qₕ","η꜀ = 1 − T𝚌/Tₕ","COP冰箱 = Q𝚌/Wᵢₙ　　COP熱泵 = Qₕ/Wᵢₙ","ΔS = ∫δQᵣₑᵥ/T","η = 1 − 1/rᵞ⁻¹"];
const englishKeys=[null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,"COP refrigerator = Q𝚌/Wᵢₙ　　COP heat pump = Qₕ/Wᵢₙ",null,null];
if(materialKeys.length!==explicit.length||thermoKeys.length!==thermo.length)throw Error('Formula table count mismatch');
materialKeys.forEach((s,i)=>add(s,explicit[i]));thermoKeys.forEach((s,i)=>add(s,thermo[i]));
add(englishKeys[16],S`\mathrm{COP}_{\mathrm{refrigerator}}=\frac{Q_c}{W_{in}},\quad \mathrm{COP}_{\mathrm{heat\ pump}}=\frac{Q_h}{W_{in}}`);
add('∂C/∂t=−∂J/∂x',S`\frac{\partial C}{\partial t}=-\frac{\partial J}{\partial x}`);
add('D₀e^(−Q/RT)',S`D_0e^{-\frac{Q}{RT}}`);
add('D=D₀e^(−Q/RT)',S`D=D_0e^{-\frac{Q}{RT}}`);
const mathWord=/^(?:[a-zA-Z]|[A-Z]{1,4}[0-9]*|(?:[A-Za-z]{1,3}[0-9]+)+|Cu|Ni|Fe|Al|Ag|Au|Zn|Na|Cl|Ti|Si|abs|sin|cos|tan|arcsin|arccos|arctan|ln|log|exp|erf|sqrt|at|wt|mol|atoms|sites|vacancies|kg|cm|mm|nm|kPa|MPa|GPa|Pa|kJ|eV|mL|Hz|Vcell|Rsolute|Rsolvent|Af|tf|df|Hf|Tm|Dt|kT|Ntotal|Nv|Ev|D0|Cx|Cs|C0|Vf|Vi|Th|Tc|Qh|Qc|Win|Wout|ms|dx|dC|dV|dε|Mg|mL)$/;
const token=/[A-Za-z]+[0-9]*|(?:\d+(?:\.\d+)?|\.\d+)(?:[eE][+-]?\d+)?|[α-ωΑ-Ωℓ∂∫∑∞₀-₉ₐ-ₜᵢᵣᵤᵥᵦᵧⱼ𝚌𝒻꜀ᴴᶜᴮ⁰¹²³⁴⁵⁶⁷⁸⁹⁻⁺ᵞ√=≈∝≤≥≠+−×÷·/*^_<>°%±⊥∥|()\[\]{}⟨⟩-]|[ \t]+|[^\n]/gu;
const special=/[₀-₉ₐ-ₜᵢᵣᵤᵥᵦᵧⱼ𝚌𝒻꜀ᴴᶜᴮ⁰¹²³⁴⁵⁶⁷⁸⁹ᵞ√∂∫∑]/u;
function eligible(s){
 return /[=≈∝≤≥≠×÷^√∂∫∑⊥∥]/.test(s)||/^(?:[A-Za-zα-ωΑ-Ω]+\*|(?:Hf|Tm|Af|tf|df|D0|Nv|Ev|Ntotal|Cx|Cs|C0|Vf|Vi|Th|Tc|Qh|Qc|Win|Wout))$/.test(s.trim())||special.test(s)||/\d[eE][+-]?\d+/.test(s)||/\d\s*[-+−/]\s*[\dA-Za-zα-ω]/.test(s)||/(?:[A-Za-zα-ω]|\))\s*\/\s*(?:[A-Za-zα-ω]|\()/.test(s)&&!/^\s*[A-Z]{2,}\s*\/\s*[A-Z]{2,}\s*$/.test(s)||/\d\s*%|\d\s*°/.test(s)
}
function fragments(text){
 const out=[];let cur='';
 const emit=()=>{if(!cur)return;let m=cur.match(/^(\s*)(.*?)(\s*)$/s),val=m[2];if(m[1])out.push([m[1],false]);if(val)out.push([val,eligible(val)&&!/^[\s<>=+−*/^()\[\]°%.-]+$/.test(val)]);if(m[3])out.push([m[3],false]);cur=''};
 for(const m of text.matchAll(token)){
  let t=m[0],ok=/^[A-Za-z]/.test(t)?mathWord.test(t):/^[\d.]/.test(t)?t!=='.':/^[ \t]$|^[ \t]+$|^[α-ωΑ-Ωℓ∂∫∑∞₀-₉ₐ-ₜᵢᵣᵤᵥᵦᵧⱼ𝚌𝒻꜀ᴴᶜᴮ⁰¹²³⁴⁵⁶⁷⁸⁹⁻⁺ᵞ√=≈∝≤≥≠+−×÷·/*^_<>°%±⊥∥|()\[\]{}⟨⟩-]$/u.test(t);
  if(t===','&&(/[([]/.test(cur))&&(/[([]/.test(cur.replace(/[^()[\]]/g,''))))ok=true;if(ok)cur+=t;else{emit();out.push([t,false])}
 }emit();return out;
}
function formatted(raw,aligned){const fixed=raw.trim();if(known.has(fixed))return known.get(fixed);return convert(fixed,aligned)}
const api={convert:formatted,fragments,known,materialKeys,thermoKeys};
if(typeof module==='object'&&module.exports){module.exports=api;return}
const targets='main .formula, main .note-card, main .question-en, main .feedback, main .solution, main .unit, main #questionCard, main #finalPractice, main #examPane, main #practice, main #wrongPane, #historyList, #recentList, #formulas, #concept, #prompt, #feedback, #solution, #reviewList, #unit, #simResult, #backup, #exam-questions';
let scheduled=false;
function mathNode(raw,display,align,boxed=false){
 if(!known.has(raw.trim())){let stack=[];for(const c of raw){if('(['.includes(c))stack.push(c);else if(')]'.includes(c)){if(stack.pop()!==(c===')'?'(':'['))return null}}if(stack.length)return null}let span=document.createElement('span');span.className=display?'study-math study-math-display':'study-math';span.dataset.source=raw;try{
  root.katex.render(boxed?'\\boxed{'+formatted(raw,align)+'}':formatted(raw,align),span,{displayMode:display,throwOnError:true,strict:'ignore',trust:false,output:'htmlAndMathml'});
 }catch{return null}return span
}
function renderText(n){
 const parent=n.parentElement;if(!parent||parent.closest('.study-math,script,style,input,textarea,select,option,button,canvas,svg,[contenteditable],.badge,.tag,.progress-row,.filter-label,summary,nav,header,#cloudDialog,#accountDialog'))return;
 if(!parent.closest(targets))return;
 const raw=n.nodeValue;if(!raw||!raw.trim())return;
 const exact=known.has(raw.trim()),step=parent.closest('.solution li,#solution li,#exam-questions details li'),onlyMath=exact||(/^[\s\dA-Za-zα-ωΑ-Ωℓ∂∫∑∞₀-₉ₐ-ₜᵢᵣᵤᵥᵦᵧⱼ𝚌𝒻꜀ᴴᶜᴮ⁰¹²³⁴⁵⁶⁷⁸⁹⁻⁺ᵞ√=≈∝≤≥≠+−×÷·/*^_<>°%±⊥∥|()\[\]{}⟨⟩-]+$/u.test(raw.trim().replace(/。$/,''))&&fragments(raw.replace(/。$/,'')).filter(x=>x[1]).length===1);
 if(exact){const el=mathNode(raw,true,false);if(el)n.replaceWith(el);return}
 const parts=fragments(raw);if(parent.matches('.solution strong')){for(const p of parts)if(/^[-−+]?\d+(?:\.\d+)?(?:\s+[A-Za-z]+)?$/.test(p[0].trim()))p[1]=true}if(!parts.some(p=>p[1]))return;let frag=document.createDocumentFragment(),changed=false;
 for(let index=0;index<parts.length;index++){const [part,isMath]=parts[index];if(isMath){const chain=(part.match(/[=≈]/g)||[]).length>=2;const clean=part.trim();const node=mathNode(clean,Boolean(step&&(chain||onlyMath)),Boolean(step&&chain),Boolean(parent.matches('.solution strong')&&/^[-−+]?\d/.test(clean)));if(node){frag.append(node);changed=true;if(node.classList.contains('study-math-display')&&parts.slice(index+1).every(p=>!p[1]&&/^[\s。\.]*$/.test(p[0])))break;continue}}frag.append(document.createTextNode(part))}
 if(changed){frag.normalize();n.replaceWith(frag)}
}
function scan(){scheduled=false;if(!root.katex||!document.body)return;const walker=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);const texts=[];while(walker.nextNode())texts.push(walker.currentNode);texts.forEach(renderText)}
function schedule(){if(!scheduled){scheduled=true;requestAnimationFrame(scan)}}
function boot(){new MutationObserver(records=>{if(records.some(r=>r.target.nodeType===3?!r.target.parentElement?.closest('.study-math'):!r.target.closest?.('.study-math')))schedule()}).observe(document.body,{subtree:true,childList:true,characterData:true});schedule()}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot,{once:true});else boot();
root.addEventListener('load',schedule,{once:true});
})(typeof window!=='undefined'?window:globalThis);
