const endpoint = 'https://ganzyii-comments.anzyii-comments.workers.dev/salmon';
const el = id => document.getElementById(id);
let player = crypto.randomUUID();
let slices = 0;
let offset = 0;
let version = 0;
try {
  player = localStorage.getItem('salmon-player') || player;
  localStorage.setItem('salmon-player', player);
  el('nickname').value = localStorage.getItem('salmon-nickname') || '';
} catch {}
function updateCount(value) {
  slices = value;
  el('count').value = String(value);
  el('compare').textContent = value===60 ? '和 Ganzyii 打平！' : value>60 ? '超过 Ganzyii '+(value-60)+' 片！' : '距 Ganzyii 的纪录还差 '+(60-value)+' 片';
}
el('eat').onclick = () => updateCount(slices+1);
el('reset').onclick = () => updateCount(0);
async function board(start=0) {
  const current = ++version;
  try {
    const res = await fetch(endpoint+'?offset='+start);
    if (!res.ok) throw new Error();
    const data = await res.json();
    if (current!==version) return;
    const rows = data.rows.map(score => {
      const row = document.createElement('tr');
      for (const value of [score.place,score.nickname+(score.host?' ☆ 本人纪录':''),score.slices+' 片']) row.insertCell().textContent=value;
      return row;
    });
    el('scores').replaceChildren(...rows);
    el('latest').textContent = data.latest ? '最近上榜：'+data.latest.nickname+' · '+data.latest.slices+' 片' : '等第一位访客上榜。';
    offset = start;
    el('more').hidden = !data.more;
    el('prev').hidden = start===0;
    el('board-status').textContent = '';
  } catch { if (current===version) el('board-status').textContent='榜单暂时加载失败，请点刷新榜单。'; }
}
el('refresh').onclick = () => board();
el('more').onclick = () => board(offset+50);
el('prev').onclick = () => board(Math.max(0,offset-50));
el('join').onsubmit = async event => {
  event.preventDefault();
  const nickname=el('nickname').value.normalize('NFKC').trim();
  const feedback=el('feedback');
  if (!nickname || nickname.toLowerCase()==='ganzyii') { feedback.textContent='请换一个自己的昵称。'; return; }
  if (!slices) { feedback.textContent='先点一下“再吃一片”吧。'; return; }
  const submit=el('join').querySelector('button');
  submit.disabled=true;
  try {
    const res=await fetch(endpoint,{method:'POST',body:new URLSearchParams({nickname,player,slices:String(slices)})});
    if (res.status===429) { feedback.textContent='提交得有点快，过一分钟再试。'; return; }
    if (!res.ok) throw new Error();
    const record=await res.json();
    feedback.textContent='已上榜！你的最高纪录是 '+record.slices+' 片。';
    try { localStorage.setItem('salmon-nickname',nickname); } catch {}
    await board();
  } catch { feedback.textContent='提交失败，你的计数还在，可以重试。'; }
  finally { submit.disabled=false; }
};
board();
