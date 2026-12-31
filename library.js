// Home Library screens.
let L, editId='', ft='', fg='', fa='';
const pics={};
const genre=id=>L.genres.find(g=>g.id===id)||{name:'No genre',type:''};
const authors=()=>[...new Map(L.books.map(b=>[b.author.toLowerCase(),b.author])).values()].sort((a,b)=>a.localeCompare(b));
const options=(list,sel,first)=>`<option value="">${first}</option>`+list.map(([v,t])=>`<option value="${esc(v)}" ${v===sel?'selected':''}>${esc(t)}</option>`).join('');
const genreList=type=>L.genres.filter(g=>!type||g.type===type).map(g=>[g.id,`${g.name} (${g.type})`]);
const card=b=>fold('B|'+b.id,`${b.title} by ${b.author}`,`<div class="pic"></div><p>Genre: ${esc(genre(b.genre).name)} (${esc(genre(b.genre).type)})<br>Location: ${esc(b.location||'Not set')}</p><p>${b.reads.map((r,n)=>`Read ${n+1}: ${esc(r.s||'?')} to ${esc(r.e||'in progress')}`).join('<br>')||'No reading dates yet.'}</p><p style="white-space:pre-wrap">${esc(b.notes)}</p><button data-edit="${esc(b.id)}">Edit</button>`,b.hasPhoto?`data-pic="${esc(b.id)}"`:'');
const readRow=(r={})=>`<div class="box read"><label>Started<input type="date" class="s" value="${esc(r.s)}"></label><label>Completed<input type="date" class="e" value="${esc(r.e)}"></label></div>`;
const loading='<p>Loading your library…</p>';

Object.assign(screens,{
  library:()=>'<h1>Home Library</h1>'+[['libBooks','Books'],['libAuthors','Authors'],['libEdit','Add book'],['libGenres','Configure genres']].map(([s,t])=>`<button data-go="${s}">${t}</button>`).join(''),
  libBooks(){
    if(!L)return loading;
    const list=L.books.filter(b=>(!ft||genre(b.genre).type===ft)&&(!fg||b.genre===fg)&&(!fa||b.author.toLowerCase()===fa.toLowerCase())).sort((a,b)=>a.title.localeCompare(b.title));
    return `<h2>Books</h2><select data-filter="type">${options([['Fiction','Fiction'],['Non-fiction','Non-fiction']],ft,'Fiction and non-fiction')}</select><select data-filter="genre">${options(genreList(ft),fg,'All genres')}</select><select data-filter="author">${options(authors().map(a=>[a,a]),fa,'All authors')}</select><p>${list.length} book(s)</p>`+list.map(card).join('');
  },
  libAuthors:()=>!L?loading:'<h2>Authors</h2>'+(authors().map(a=>{
    const books=L.books.filter(b=>b.author.toLowerCase()===a.toLowerCase());
    return fold('A|'+a.toLowerCase(),`${a} (${books.length})`,`<div class="pic"></div><label>Add or replace author picture<input type="file" accept="image/*" data-author="${esc(a)}"></label>`+books.map(card).join(''),L.authorPhotos.includes(a.toLowerCase())?`data-pic="@${esc(a)}"`:'');
  }).join('')||'<p>No books yet.</p>'),
  libEdit(){
    if(!L)return loading;
    if(!L.genres.length)return '<p>Add a genre first.</p><button data-go="libGenres">Configure genres</button>';
    const b=L.books.find(b=>b.id===editId)||{reads:[]};
    const places=[...new Set([...L.books.map(b=>b.location),...D.locations.map(l=>l.id),'Bedroom','Office'])].filter(Boolean);
    return `<h2>${b.id?'Edit':'Add'} book</h2><input id="title" placeholder="Title" value="${esc(b.title)}"><input id="author" placeholder="Author" list="authorList" value="${esc(b.author)}"><datalist id="authorList">${authors().map(a=>`<option value="${esc(a)}">`).join('')}</datalist><select id="genre">${options(genreList(),b.genre,'Choose a genre')}</select><input id="location" placeholder="Location, such as Office" list="placeList" value="${esc(b.location)}"><datalist id="placeList">${places.map(p=>`<option value="${esc(p)}">`).join('')}</datalist><div id="reads">${(b.reads.length?b.reads:[{}]).map(readRow).join('')}</div><button class="plain" data-lib="read">Add another read</button><textarea id="notes" rows="5" maxlength="40000" placeholder="Notes">${esc(b.notes)}</textarea><label>Book picture<input id="cover" type="file" accept="image/*"></label><button data-lib="save">Save book</button>`;
  },
  libGenres:()=>!L?loading:'<h2>Genres</h2>'+[{id:'',name:'',type:'Fiction'},...L.genres].map(g=>`<div class="box" data-genre="${esc(g.id)}">${g.id?'':'<b>New genre</b>'}<input value="${esc(g.name)}" placeholder="Genre name"><select>${['Fiction','Non-fiction'].map(t=>`<option ${t===g.type?'selected':''}>${t}</option>`).join('')}</select><button>${g.id?'Save changes':'Add genre'}</button></div>`).join('')
});

// Pictures load automatically when a section is opened.
async function showPic(d){
  const key=d.dataset.pic,box=d.querySelector(':scope > .pic');
  if(!key||box.innerHTML)return;
  box.textContent='Loading picture…';
  try{
    pics[key]??=fetch(API,{method:'POST',body:JSON.stringify({action:'libPhoto',token,...(key[0]==='@'?{author:key.slice(1)}:{id:key})})}).then(r=>r.json()).then(j=>{if(!j.ok)throw Error(j.error);return j.photo});
    box.innerHTML=`<img alt="" src="${esc(await pics[key])}">`;
  }catch(e){delete pics[key];box.textContent='Picture did not load. Close and reopen to retry.'}
}
const afterRender=()=>document.querySelectorAll('details[data-pic][open]').forEach(showPic);
document.addEventListener('toggle',e=>{if(e.target.open&&e.target.isConnected)showPic(e.target)},true);

let newId=crypto.randomUUID();
document.addEventListener('click',async e=>{
  const b=e.target.closest('button');if(!b)return;
  if(b.dataset.edit){editId=b.dataset.edit;screen='libEdit';render();scrollTo(0,0)}
  if(b.dataset.lib==='read')$('#reads').insertAdjacentHTML('beforeend',readRow());
  if(b.dataset.lib==='save'){
    const id=editId||newId;
    const body={action:'libBook',id,reads:[...document.querySelectorAll('.read')].map(r=>({s:r.querySelector('.s').value,e:r.querySelector('.e').value})).filter(r=>r.s||r.e)};
    ['title','author','genre','location','notes'].forEach(k=>body[k]=$('#'+k).value);
    try{body.photo=await shrink($('#cover').files[0])}catch(err){return say('That picture could not be read. Try a JPEG or PNG.')}
    if(await api(body)){delete pics[id];newId=crypto.randomUUID();editId='';ft=fg=fa='';screen='libBooks';opened.add('B|'+id);render();say('Book saved.')}
  }
  const box=b.closest('[data-genre]');
  if(box&&await api({action:'libGenre',id:box.dataset.genre||crypto.randomUUID(),name:box.querySelector('input').value,type:box.querySelector('select').value})){render();say('Genre saved.')}
});
document.addEventListener('change',async e=>{
  const t=e.target,f=t.dataset.filter;
  if(f){if(f==='type'){ft=t.value;fg=''}if(f==='genre')fg=t.value;if(f==='author')fa=t.value;render()}
  if(t.dataset.author){
    try{const author=t.dataset.author;if(await api({action:'libAuthor',author,photo:await shrink(t.files[0])})){delete pics['@'+author];render();say('Picture saved.')}}
    catch(err){say('That picture could not be read. Try a JPEG or PNG.')}
  }
});
