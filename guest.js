const service = 'https://ganzyii-comments.anzyii-comments.workers.dev';
const byId = id => document.getElementById(id);
const titles = {green:'绿色双元创新', insurance:'董责险', fraud:'医保欺诈', multimodal:'多模态情感分析', bunching:'Bunching 讲解'};
const selected = new URLSearchParams(location.search).get('topic');
const topic = byId('record') ? 'sing' : Object.hasOwn(titles, selected) ? selected : 'home';
if (titles[topic]) byId('prompt').textContent = '聊聊这项研究 · ' + titles[topic];
const statusLine = byId('status');
let clip;
let previewURL;
if (byId('record')) {
  const start = byId('record'), stop = byId('stop'), mic = byId('mic');
  start.onclick = async () => {
    start.disabled = true;
    let stream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({audio:true});
      const recorder = new MediaRecorder(stream, {audioBitsPerSecond:48000});
      const chunks = [];
      recorder.ondataavailable = e => { if (e.data.size) chunks.push(e.data); };
      const finish = () => { if (recorder.state === 'recording') recorder.stop(); };
      const timer = setTimeout(finish, 30000);
      stop.onclick = finish;
      recorder.onstop = () => {
        clearTimeout(timer);
        stream.getTracks().forEach(t => t.stop());
        clip = new Blob(chunks, {type:recorder.mimeType});
        if (previewURL) URL.revokeObjectURL(previewURL);
        previewURL = URL.createObjectURL(clip);
        byId('preview').src = previewURL;
        byId('preview').hidden = false;
        mic.textContent = '已录好，可以试听或重录。';
        start.disabled = false;
        stop.disabled = true;
      };
      recorder.start();
      stop.disabled = false;
      mic.textContent = '正在录音…';
    } catch {
      stream?.getTracks().forEach(t => t.stop());
      start.disabled = false;
      mic.textContent = '请在支持录音的浏览器中打开页面，并允许使用麦克风。';
    }
  };
}
async function refresh() {
  const response = await fetch(service + '/?topic=' + topic);
  if (!response.ok) throw new Error();
  const rows = await response.json();
  const list = byId('entries');
  list.replaceChildren();
  for (const row of rows) {
    const li = document.createElement('li');
    li.textContent = row.author + ' · ' + row.message;
    if (row.voice) {
      const audio = document.createElement('audio');
      audio.controls = true;
      audio.preload = 'none';
      audio.src = service + '/?audio=' + encodeURIComponent(row.id);
      li.append(audio);
    }
    list.append(li);
  }
}
if (!service) {
  statusLine.textContent = '公开留言尚未开放。' + (topic === 'sing' ? '当前录音仅供本机试听。' : '');
} else {
  byId('post').disabled = false;
  statusLine.textContent = '署名可以留空。提交后由 Ganzyii 审核，通过后其他人可以' + (topic === 'sing' ? '阅读和收听。' : '阅读。');
  refresh().catch(() => { statusLine.textContent = '留言暂时加载失败，请稍后刷新。'; });
}
byId('guest').onsubmit = async event => {
  event.preventDefault();
  if (!service) return;
  const form = event.currentTarget;
  if (!clip && !form.elements.message.value.trim()) { statusLine.textContent = '请留下一段文字或录音。'; return; }
  byId('post').disabled = true;
  try {
    const data = new FormData(form);
    data.set('topic', topic);
    if (clip) data.set('audio', clip, 'voice');
    const response = await fetch(service, {method:'POST',body:data});
    if (response.status === 429) { statusLine.textContent = '提交得有点快，请稍后再试。'; return; }
    if (response.status === 413) { statusLine.textContent = '录音文件太大，请重录短一些再提交。'; return; }
    if (!response.ok) throw new Error();
    statusLine.textContent = '已收到，审核后将公开显示。';
    form.reset();
    clip = undefined;
    if (previewURL) { URL.revokeObjectURL(previewURL); byId('preview').removeAttribute('src'); byId('preview').hidden = true; }
  } catch { statusLine.textContent = '提交失败，请稍后再试。'; }
  finally { byId('post').disabled = false; }
};
