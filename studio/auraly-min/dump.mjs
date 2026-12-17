// node dump.mjs slug -> lines "t: words" breaking on gaps>0.35 or punctuation
const w = require(process.cwd()+"/t_"+process.argv[2]+"/transcript.json"); let line=[], t0=null, out=[];
w.forEach((x,i)=>{ if(t0===null)t0=x.start; line.push(x.text); const nx=w[i+1]; if(!nx||nx.start-x.end>0.35||/[.?!]$/.test(x.text)){out.push(t0.toFixed(2)+(nx&&nx.start-x.end>0.35?` [gap ${(nx.start-x.end).toFixed(2)}]`:"")+": "+line.join(" "));line=[];t0=null;} });
console.log(out.join("\n"));
