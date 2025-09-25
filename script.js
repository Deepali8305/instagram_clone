/* InstaClone — polished UI + login-first flow
   Features: Login / Signup (localStorage), posts (image base64), likes, comments, stories, follow/unfollow.
*/

const KEYS = {
  USERS: 'ic_users_v2',
  CURRENT: 'ic_current_v2',
  POSTS: 'ic_posts_v2',
  STORIES: 'ic_stories_v2'
};

const $ = (s, el=document) => el.querySelector(s);
const $$ = (s, el=document) => Array.from((el||document).querySelectorAll(s));
const uid = (p='id') => p + '_' + Math.random().toString(36).slice(2,9);

function read(k, def){ try{ const r = localStorage.getItem(k); return r?JSON.parse(r):def }catch(e){ return def } }
function write(k,v){ localStorage.setItem(k, JSON.stringify(v)) }

// seed
function seed(){
  if(!read(KEYS.USERS, null)){
    const users = [
      { id:'u_alex', name:'Alex Rider', username:'alex', bio:'Photographer', following:[] },
      { id:'u_sara', name:'Sara Khan', username:'sara', bio:'Traveler', following:[] },
      { id:'u_deep', name:'Deepali', username:'deepali', bio:'Full-stack dev', following:[] }
    ];
    write(KEYS.USERS, users);
  }
  if(!read(KEYS.POSTS, null)) write(KEYS.POSTS, []);
  if(!read(KEYS.STORIES, null)){
    const stories = [
      { id: uid('s'), userId:'u_alex', image:'', createdAt: Date.now()-1000*60*60 },
      { id: uid('s'), userId:'u_sara', image:'', createdAt: Date.now()-1000*30 }
    ];
    write(KEYS.STORIES, stories);
  }
}
seed();

let USERS = read(KEYS.USERS, []);
let POSTS = read(KEYS.POSTS, []);
let STORIES = read(KEYS.STORIES, []);
let CURRENT = read(KEYS.CURRENT, null);

/* DOM refs */
const authScreen = $('#authScreen');
const appScreen = $('#appScreen');
const loginForm = $('#loginForm');
const signupForm = $('#signupForm');
const showSignupBtn = $('#showSignupBtn');
const backToLogin = $('#backToLogin');
const signupBtn = $('#signupBtn');

const composerAvatar = $('#composerAvatar');
const composerText = $('#composerText');
const postFile = $('#postFile');
const postBtn = $('#postBtn');
const imgPreviewWrap = $('#imgPreviewWrap');
const imgPreview = $('#imgPreview');

const postsContainer = $('#postsContainer');
const storiesBar = $('#storiesBar');
const suggestionsList = $('#suggestionsList');

const postModal = $('#postModal');
const modalContent = $('#modalContent');
const closeModal = $('#closeModal');

const openExploreBtn = $('#openExploreBtn');
const exploreModal = $('#exploreModal');
const exploreGrid = $('#exploreGrid');
const closeExplore = $('#closeExplore');

const logoutButton = $('#logoutBtn');

/* Auth handlers */
showSignupBtn.addEventListener('click', ()=> {
  loginForm.classList.add('hidden'); signupForm.classList.remove('hidden'); $('#authSwitch').classList.add('hidden');
});
backToLogin.addEventListener('click', ()=> {
  signupForm.classList.add('hidden'); loginForm.classList.remove('hidden'); $('#authSwitch').classList.remove('hidden');
});

loginForm.addEventListener('submit', (e)=>{
  e.preventDefault();
  const id = $('#loginIdentifier').value.trim().toLowerCase();
  if(!id) return alert('Enter username or seeded user (alex / sara / deepali).');
  const user = USERS.find(u => u.username === id || u.username === id.toLowerCase());
  if(!user) { alert('User not found. Try signup or use seeded usernames: alex, sara, deepali'); return; }
  CURRENT = { id: user.id, name: user.name, username: user.username, bio: user.bio, following: user.following || [] };
  persist();
  enterApp();
});

signupForm.addEventListener('submit', (e)=>{
  e.preventDefault();
  const name = $('#signupName').value.trim();
  const username = $('#signupUsername').value.trim().toLowerCase();
  if(!name || !username) return alert('Provide name and username.');
  if(USERS.find(u=>u.username===username)) return alert('Username taken.');
  const newUser = { id: uid('u'), name, username, bio:'New user', following: [] };
  USERS.push(newUser);
  CURRENT = { id: newUser.id, name: newUser.name, username: newUser.username, bio:newUser.bio, following: [] };
  persist();
  enterApp();
});

function persist(){ write(KEYS.USERS, USERS); write(KEYS.POSTS, POSTS); write(KEYS.STORIES, STORIES); write(KEYS.CURRENT, CURRENT); }

/* Enter app */
function enterApp(){
  authScreen.classList.add('hidden'); appScreen.classList.remove('hidden');
  USERS = read(KEYS.USERS, USERS); POSTS = read(KEYS.POSTS, POSTS); STORIES = read(KEYS.STORIES, STORIES); CURRENT = read(KEYS.CURRENT, CURRENT);
  renderAll();
}

/* Auto enter if already logged */
if(CURRENT && CURRENT.id) enterApp();

/* Renderers */
function renderAll(){
  USERS = read(KEYS.USERS, USERS); POSTS = read(KEYS.POSTS, POSTS); STORIES = read(KEYS.STORIES, STORIES); CURRENT = read(KEYS.CURRENT, CURRENT);
  renderStories(); renderPosts(); renderSuggestions(); renderUserPanel(); renderExplore();
}

function renderUserPanel(){
  if(!CURRENT) return;
  composerAvatar.textContent = (CURRENT.username && CURRENT.username[0].toUpperCase()) || 'U';
  // add logout if available
  if(!logoutButton && document.querySelector('#logoutBtn')) {
    // noop
  }
}

/* Stories */
function renderStories(){
  storiesBar.innerHTML = '';
  STORIES.forEach(s=>{
    const u = USERS.find(x=>x.id===s.userId) || { username: 'user' };
    const item = document.createElement('div');
    item.className = 'story-item';
    item.innerHTML = `
      <div class="story-ring">
        <div class="story-avatar">${(u.username||'U')[0].toUpperCase()}</div>
      </div>
      <div class="text-xs mt-2">${u.username}</div>
    `;
    item.addEventListener('click', ()=> openStory(s));
    storiesBar.appendChild(item);
  });
}

/* Posts */
function renderPosts(){
  postsContainer.innerHTML = '';
  const list = POSTS.slice().sort((a,b)=>b.createdAt - a.createdAt);
  list.forEach(p=>{
    const author = USERS.find(u=>u.id===p.userId) || { username:'unknown' };
    const liked = CURRENT && (p.likes||[]).includes(CURRENT.id);
    const card = document.createElement('div');
    card.className = 'bg-white rounded-lg border post-card overflow-hidden';
    card.innerHTML = `
      <div class="p-3 flex items-center gap-3">
        <div class="w-10 h-10 rounded-full bg-gray-200 flex items-center justify-center font-semibold">${(author.username||'U')[0].toUpperCase()}</div>
        <div class="flex-1">
          <div class="font-semibold">${author.username}</div>
          <div class="text-xs text-gray-400">${new Date(p.createdAt).toLocaleString()}</div>
        </div>
        <button class="view-post-btn text-sm px-2 py-1" data-id="${p.id}">View</button>
      </div>
      ${p.image? `<img src="${p.image}" class="post-image">` : ''}
      <div class="p-3">
        <div class="flex items-center gap-3 mb-2">
          <button class="like-btn ${liked? 'liked':''}" data-id="${p.id}">${liked ? '♥' : '♡'} <span class="likes-count">${(p.likes||[]).length}</span></button>
          <button class="comment-toggle-btn" data-id="${p.id}">💬 ${ (p.comments||[]).length }</button>
        </div>
        <div class="text-sm"><span class="font-semibold">${author.username}</span> ${p.text || ''}</div>

        <div class="mt-3 comments-section hidden" data-id="${p.id}">
          <div class="space-y-2">
            ${(p.comments||[]).map(c=>`<div class="text-sm"><span class="font-semibold">${c.by}</span> ${c.text}</div>`).join('')}
          </div>
          <div class="mt-2 flex gap-2">
            <input class="flex-1 comment-input border rounded px-2 py-1" placeholder="Add a comment..." />
            <button class="comment-post-btn bg-[#3897f0] text-white px-3 py-1 rounded" data-id="${p.id}">Post</button>
          </div>
        </div>
      </div>
    `;
    postsContainer.appendChild(card);
  });

  // bind
  $$('.like-btn').forEach(b=>{
    b.onclick = ()=> {
      if(!CURRENT) return alert('Please login first.');
      toggleLike(b.dataset.id);
      renderPosts();
    };
  });
  $$('.comment-toggle-btn').forEach(b=>{
    b.onclick = ()=> {
      const sec = document.querySelector(`.comments-section[data-id="${b.dataset.id}"]`);
      if(sec) sec.classList.toggle('hidden');
    };
  });
  $$('.comment-post-btn').forEach(b=>{
    b.onclick = ()=> {
      if(!CURRENT) return alert('Please login.');
      const id = b.dataset.id;
      const input = b.closest('.comments-section').querySelector('.comment-input');
      const txt = input.value.trim();
      if(!txt) return;
      addComment(id, { by: CURRENT.username, text: txt, at: Date.now() });
      renderPosts();
    };
  });
  $$('.view-post-btn').forEach(btn=>{
    btn.onclick = ()=> openPostModal(btn.dataset.id);
  });
}

/* Suggestions */
function renderSuggestions(){
  // optional area — not shown in this UI version but keep data updated
}

/* Explore grid */
function renderExplore(){
  // fill explore modal if needed
}

/* Actions */
function toggleLike(postId){
  if(!CURRENT) return;
  const p = POSTS.find(x=>x.id===postId); if(!p) return;
  p.likes = p.likes||[];
  if(p.likes.includes(CURRENT.id)) p.likes = p.likes.filter(x=>x!==CURRENT.id);
  else p.likes.push(CURRENT.id);
  persist();
}

function addComment(postId, comment){
  const p = POSTS.find(x=>x.id===postId); if(!p) return;
  p.comments = p.comments || []; p.comments.push(comment); persist();
}

function persist(){ write(KEYS.USERS, USERS); write(KEYS.POSTS, POSTS); write(KEYS.STORIES, STORIES); write(KEYS.CURRENT, CURRENT); }

/* Post creation */
postFile.addEventListener('change', (e)=>{
  const f = e.target.files[0];
  if(!f) return;
  const r = new FileReader();
  r.onload = (evt)=> {
    imgPreview.src = evt.target.result;
    imgPreview.dataset.base = evt.target.result;
    imgPreviewWrap.classList.remove('hidden');
  };
  r.readAsDataURL(f);
});

postBtn.addEventListener('click', ()=>{
  if(!CURRENT){ alert('Login required'); return; }
  const text = composerText.value.trim();
  const image = imgPreview.dataset.base || '';
  const newPost = { id: uid('p'), userId: CURRENT.id, text, image, likes: [], comments: [], createdAt: Date.now() };
  POSTS.push(newPost); persist();
  composerText.value = ''; imgPreview.src=''; imgPreview.dataset.base=''; imgPreviewWrap.classList.add('hidden');
  renderPosts();
});

/* Open post modal */
function openPostModal(id){
  const p = POSTS.find(x=>x.id===id); if(!p) return;
  const author = USERS.find(u=>u.id===p.userId) || {};
  modalContent.innerHTML = `
    <div class="md:flex gap-4">
      <div class="md:flex-1">
        ${p.image ? `<img src="${p.image}" class="modal-img rounded-md" />` : '<div class="bg-gray-100 h-64 flex items-center justify-center">No Image</div>'}
      </div>
      <div class="md:w-1/2 p-3">
        <div class="flex items-center gap-3 mb-3">
          <div class="w-12 h-12 rounded-full bg-gray-200 flex items-center justify-center font-semibold">${(author.username||'U')[0].toUpperCase()}</div>
          <div><div class="font-semibold">${author.username}</div><div class="text-xs text-gray-400">${new Date(p.createdAt).toLocaleString()}</div></div>
        </div>
        <div class="mb-3"><span class="font-semibold">${author.username}</span> ${p.text || ''}</div>
        <div class="mb-3"><strong>${(p.likes||[]).length}</strong> likes</div>
        <div class="space-y-2 mb-3">${(p.comments||[]).map(c=>`<div class="text-sm"><span class="font-semibold">${c.by}</span> ${c.text}</div>`).join('')}</div>
        <div class="flex gap-2"><input id="modalCommentInput" class="flex-1 border rounded px-2 py-1" placeholder="Add a comment..." /><button id="modalCommentBtn" class="bg-[#3897f0] text-white px-3 py-1 rounded">Post</button></div>
      </div>
    </div>
  `;
  postModal.classList.remove('hidden');
  $('#modalCommentBtn').onclick = ()=>{
    const txt = $('#modalCommentInput').value.trim();
    if(!txt) return;
    if(!CURRENT){ alert('Login required'); return; }
    addComment(id, { by: CURRENT.username, text: txt, at: Date.now() });
    openPostModal(id);
  };
}
closeModal.onclick = ()=> postModal.classList.add('hidden');
postModal.addEventListener('click', (e)=> { if(e.target === postModal) postModal.classList.add('hidden'); });

/* Stories open */
function openStory(s){
  const user = USERS.find(u=>u.id===s.userId) || {};
  modalContent.innerHTML = `
    <div class="text-center">
      <div class="w-28 h-28 rounded-full bg-gray-200 mx-auto flex items-center justify-center text-2xl font-semibold">${(user.username||'U')[0].toUpperCase()}</div>
      <div class="mt-3 font-semibold">${user.username}</div>
      <div class="mt-4">${s.image ? `<img src="${s.image}" class="max-h-[60vh] object-contain mx-auto" />` : `<div class="h-52 w-full bg-gray-100 flex items-center justify-center">No Story</div>`}</div>
    </div>
  `;
  postModal.classList.remove('hidden');
}

/* Explore modal (basic) */
openExploreBtn.onclick = ()=> {
  renderExplore();
  // show small explore UI (reuse postModal)
  modalContent.innerHTML = `<div class="grid grid-cols-2 gap-2">${POSTS.filter(p=>p.image).slice().reverse().slice(0,24).map(p=>`<img src="${p.image}" data-id="${p.id}" class="w-full h-28 object-cover cursor-pointer rounded">`).join('')}</div>`;
  // wire images
  setTimeout(()=> {
    $$('.modal-img, #modalContent img').forEach(img => {
      img.onclick = ()=> {
        const id = img.dataset.id;
        if(id) openPostModal(id);
      }
    });
  }, 50);
  postModal.classList.remove('hidden');
};

/* small UI extras */
document.addEventListener('DOMContentLoaded', ()=> {
  // nothing special now
});

/* helper if user not logged */
function requireLogin(){ if(!CURRENT) { alert('Please login first'); return false } return true; }

renderAll();
