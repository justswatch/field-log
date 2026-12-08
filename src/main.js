import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.91.0';
import * as Y from 'https://esm.sh/yjs@13.6.27';

const SUPABASE_URL = window.ARCHIVE_CONFIG?.supabaseUrl;
const SUPABASE_KEY = window.ARCHIVE_CONFIG?.supabasePublishableKey;
const MAX_CHARS = 200_000;
const PAGE_SIZE = 50;
const LOCAL_ORIGIN = Symbol('local-edit');
const REMOTE_ORIGIN = Symbol('remote-update');
const LOAD_ORIGIN = Symbol('database-load');
const IDLE_AFTER_MS = 90_000;

const WEBSITE_RELEASES = [
  { version: 'v1.0.0', codename: 'Foundation', date: 'Initial build', status: 'released', summary: 'Authenticated shared workspace with collaborative editing and immutable revision snapshots.', items: ['Supabase Auth and member allow-list.', 'Yjs real-time document collaboration.', 'Version snapshots and restore history.'] },
  { version: 'v1.1.0', codename: 'Resilience', date: '30 Nov 2026', status: 'released', summary: 'Improved Realtime stability and session handling.', items: ['Serialized browser auth-lock handling.', 'Realtime token synchronization and cached document channels.'] },
  { version: 'v1.2.0', codename: 'Ledger', date: '1 Dec 2026', status: 'released', summary: 'Introduced named saves, revision browsing, and website release notes.', items: ['Named revision snapshots.', 'Revision comparison and restore-as-new-version workflow.', 'Dedicated UPDATES view.'] },
  { version: 'v1.3.0', codename: 'Nordic Pulse', date: 'CURRENT RELEASE', status: 'in-progress', summary: 'Polish the shared workspace and establish the permanent personal changelog experience.', items: ['Publish this permanent member-visible master roadmap.', 'Provision a MY LIFE CHANGELOG starter document for every member without replacing existing records.', 'Refine loading and navigation states across the shared workspace.', 'Paginate release history with a clear load-older control for long-running documents.'] },
  { version: 'v1.4.0', codename: 'Vice & Pine', date: 'CURRENT DEVELOPMENT', status: 'in-progress', summary: 'Personalize the workspace with distinct visual themes and readable typography. WELL member communication follows as the next feature in this release.', items: ['Nordic Forest, Vice City, Midnight Terminal, Paper Archive, and Pure Black themes.', 'Font selection and adjustable interface text size, saved per member and per browser.', 'WELL: private member chat with replies, emoji reactions, and document or immutable release links.'] },
  { version: 'v1.5.0', codename: 'Vault & Telemetry', date: 'CURRENT DEVELOPMENT', status: 'in-progress', summary: 'Make the shared library and its activity easier to manage.', items: ['Folder and document multi-selection; ownership-checked bulk Trash and empty-folder deletion; safe move, restore, and permanent-deletion workflows.', 'Live ACTIVITY feed for document and release events.', 'Recently opened, favourites, sorting, and improved search.'] },
  { version: 'v1.6.0', codename: 'Sentinel', date: 'Planned', status: 'upcoming', summary: 'Prepare the shared workspace for more members without weakening ownership boundaries.', items: ['Member invitations and role-based permissions.', 'Clear author attribution and security/session management.', 'Read-all, write-own document access remains enforced.'] },
  { version: 'v1.7.0', codename: 'Muse', date: 'Planned', status: 'upcoming', summary: 'AI-assisted writing that understands personal change records.', items: ['Suggest Added, Changed, and Removed categories and Planning, Testing, Released, Stable, or Reverted statuses from natural-language writing.', 'Inline word and phrase completion accepted with Tab and dismissed with Escape.', 'AI release summaries, contradiction warnings, and slash commands.', 'Suggestions always require member approval; published releases are never silently rewritten.'] },
  { version: 'v1.8.0', codename: 'Chronicle', date: 'Planned', status: 'upcoming', summary: 'A richer editor and a clearer view of how life changes over time.', items: ['Discord-inspired formatting: bold, italic, underline, strike, headings, lists, quotes, code, links, and dividers.', 'Keyboard shortcuts and structured release templates.', 'Compare releases side by side and search inside the archive.', 'Chronological personal development timeline.'] },
  { version: 'v1.9.0', codename: 'Achievement', date: 'Planned', status: 'upcoming', summary: 'Recognize meaningful milestones without turning personal growth into a competition.', items: ['Achievement wall for writing, documentation, discipline, and consistency.', 'Character counts, published releases, documented changes, and completion percentages.', 'Lifetime achievements remain in the record even if habits later change.', 'Anti-gaming safeguards: repeated pasted text and empty activity do not count as progress.'] },
  { version: 'v1.10.0', codename: 'Atmosphere', date: 'Planned', status: 'upcoming', summary: 'Personalize the atmosphere of the workspace.', items: ['Optional background music with play, pause, track selection, volume, and playlists.', 'Personal custom music uploads with private-by-default access.', 'Reduced motion, contrast, font size, and accessibility preferences.'] },
  { version: 'v1.11.0', codename: 'Observatory', date: 'Planned', status: 'upcoming', summary: 'Understand long-term patterns and reflect on progress.', items: ['Habit consistency analytics based on recorded evidence.', 'Weekly and monthly reflection summaries.', 'Progress comparisons between releases, not competitive member rankings.', 'Searchable activity, notification preferences, and personal statistics.'] },
  { version: 'v2.0.0', codename: 'Evolution', date: 'Long-term vision', status: 'upcoming', summary: 'A mature, scalable personal-development archive for a growing member community.', items: ['Mobile-first experience and accessibility improvements.', 'Integrated collaboration, AI-assisted documentation, and complete personal history.', 'Reliable, secure, scalable multi-member architecture.'] },
];

const $ = (id) => document.getElementById(id);
const ui = Object.fromEntries([
  'appLoader','settingsBtn','settingsPanel','closeSettingsBtn','themeSelect','fontSelect','fontSizeRange','fontSizeValue','configError','authPanel','workspace','accountLine','accountLineTop','signOutBtn','authForm','email','password','authMessage','createAccountBtn','signInBtn',
  'workspaceGrid','librarySidebar','trashPanel','folderList','folderCount','newFolderBtn','renameFolderBtn','deleteFolderBtn','documentCount','newDocumentBtn','documentSearch','documentList','folderSelectionToolbar','bulkSelectionSummary','bulkTrashDocsBtn','bulkDeleteFoldersBtn','bulkClearSelectionBtn','trashViewBtn','trashCount','trashList',
  'welcomePanel','editorWorkspace','documentBreadcrumb','documentName','documentOwner','documentStatus','documentUpdated','moveFolderSelect','archiveDocumentBtn','trashDocumentBtn','readOnlyNotice','archivedNotice',
  'openReleaseComposerBtn','toggleHistoryBtn','releaseCount','docTitle','docBody','characterCount','draftState','releaseComposer','closeReleaseComposerBtn','releaseVersion','releaseTitle','releaseStatus','addReleaseItemBtn','releaseItemsEditor','releaseNotes','publishReleaseBtn',
  'historyPanel','historyList','loadMoreReleasesBtn','deleteAllReleasesBtn','closeHistoryBtn','revisionPreview','updatesPanel','updatesList','wellPanel','wellMessages','wellForm','wellInput','wellSendBtn','wellReplying','wellReplyingText','wellCancelReply','wellShareDocument','wellShareBtn','presenceSummary','presenceMembers'
].map((id) => [id, $(id)]));

const localLockTails = new Map();
async function acquireAuthLock(name, acquireTimeout, fn) {
  const prev = localLockTails.get(name) || Promise.resolve();
  let releaseNext;
  const current = new Promise((resolve) => { releaseNext = resolve; });
  const tail = prev.catch(() => {}).then(() => current);
  localLockTails.set(name, tail);
  await prev.catch(() => {});
  try {
    if (typeof navigator !== 'undefined' && navigator.locks?.request) {
      try { return await navigator.locks.request(name, { mode: 'exclusive', steal: false, ifAvailable: false }, fn); }
      catch (error) { console.warn('Auth lock fallback:', error); return await fn(); }
    }
    return await fn();
  } finally {
    releaseNext();
    if (localLockTails.get(name) === tail) localLockTails.delete(name);
  }
}

let supabase;
let session = null;
let currentUser = null;
let currentMember = null;
let members = [];
let membersById = new Map();
let folders = [];
let documents = [];
let selectedFolderId = null;
const selectedDocumentIds = new Set();
const selectedFolderIds = new Set();
let activeDocumentId = null;
let activeDocument = null;
let active = null;
let isOwner = false;
let isSwitchingDoc = false;
let viewingRevision = null;
let revisions = [];
let revisionOffset = 0;
let revisionHasMore = false;
let revisionLoading = false;
let revisionRequestId = 0;
let libraryChannel = null;
let presenceChannel = null;
let wellChannel = null;
let wellMessages = [];
let wellReplyTo = null;
let presenceHeartbeat = null;
let activityAt = Date.now();
let lastPresenceTrackAt = 0;
let selectedView = 'home';
const docStates = new Map();

const APPEARANCE_DEFAULTS = { theme: 'nordic', font: 'inter', size: 100 };
function appearanceStorageKey() { return `archive-appearance:${currentUser?.id || 'guest'}`; }
function loadAppearance() {
  let prefs = { ...APPEARANCE_DEFAULTS };
  try { prefs = { ...prefs, ...JSON.parse(localStorage.getItem(appearanceStorageKey()) || '{}') }; } catch {}
  applyAppearance(prefs, false);
}
function saveAppearance() {
  const prefs = { theme: ui.themeSelect.value, font: ui.fontSelect.value, size: Number(ui.fontSizeRange.value) };
  try { localStorage.setItem(appearanceStorageKey(), JSON.stringify(prefs)); } catch {}
  applyAppearance(prefs, true);
}
function applyAppearance(prefs, syncControls = true) {
  const root = document.documentElement;
  root.dataset.theme = ['nordic','vice','terminal','paper','black'].includes(prefs.theme) ? prefs.theme : 'nordic';
  const fonts = { inter: 'Inter, ui-sans-serif, system-ui, sans-serif', georgia: 'Georgia, serif', mono: 'ui-monospace, SFMono-Regular, Menlo, monospace', arial: 'Arial, sans-serif' };
  root.style.setProperty('--sans', fonts[prefs.font] || fonts.inter);
  root.style.setProperty('--user-font-scale', `${Math.min(125,Math.max(90,Number(prefs.size)||100))/100}`);
  if (syncControls && ui.themeSelect) {
    ui.themeSelect.value = root.dataset.theme;
    ui.fontSelect.value = Object.hasOwn(fonts,prefs.font) ? prefs.font : 'inter';
    ui.fontSizeRange.value = Math.min(125,Math.max(90,Number(prefs.size)||100));
    ui.fontSizeValue.textContent = `${ui.fontSizeRange.value}%`;
  }
}
function openSettings() { loadAppearance(); ui.settingsPanel.classList.remove('hidden'); ui.themeSelect.focus(); }
function closeSettings() { ui.settingsPanel.classList.add('hidden'); ui.settingsBtn.focus(); }
function setWellError(message) {
  ui.wellMessages.innerHTML = `<div class="empty-state">WELL could not load: ${escapeHtml(message)}</div>`;
}
function clearWellReply() {
  wellReplyTo = null;
  ui.wellReplying.classList.add('hidden');
  ui.wellReplyingText.textContent = '';
}
async function populateWellShareOptions() {
  const available = documents.filter((doc) => !doc.trashed_at);
  ui.wellShareDocument.innerHTML = '<option value="">Choose a document…</option>' + available.map((doc) => `<option value="${escapeHtml(doc.id)}">${escapeHtml(doc.title)} · ${escapeHtml(memberName(doc.owner_id))}</option>`).join('');
}
async function loadWellMessages() {
  const [{ data: messageRows, error: messageError }, { data: reactionRows, error: reactionError }] = await Promise.all([
    supabase.from('archive_well_messages').select('*').order('created_at', { ascending: false }).limit(100),
    supabase.from('archive_well_reactions').select('*'),
  ]);
  if (messageError) throw messageError;
  if (reactionError) throw reactionError;
  wellMessages = (messageRows || []).slice().reverse();
  renderWellMessages(reactionRows || []);
  if (!wellChannel) {
    await syncRealtimeToken();
    const channel = supabase.channel('archive:well-room', { config: { private: true } });
    channel.on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'archive_well_messages' }, () => loadWellMessages().catch((error) => setWellError(error.message)));
    channel.on('postgres_changes', { event: '*', schema: 'public', table: 'archive_well_reactions' }, () => loadWellMessages().catch((error) => setWellError(error.message)));
    wellChannel = channel;
    try {
      await waitForSubscription(channel);
    } catch (error) {
      try { await supabase.removeChannel(channel); } catch {}
      wellChannel = null;
      // Chat remains usable through direct database reads/writes even if Realtime is unavailable.
      ui.wellMessages.insertAdjacentHTML('afterbegin', '<div class="well-realtime-note">LIVE UPDATES UNAVAILABLE · Messages still load and send. Refresh to retry live updates.</div>');
      console.warn('WELL Realtime subscription failed:', error);
    }
  }
}
function renderWellMessages(reactionRows = []) {
  const byId = new Map(wellMessages.map((message) => [message.id, message]));
  ui.wellMessages.innerHTML = '';
  if (!wellMessages.length) { ui.wellMessages.innerHTML = '<div class="well-empty"><span>✳</span><strong>A quiet beginning.</strong><p>Use this space to share thoughts, updates, and encouragement.</p></div>'; return; }
  wellMessages.forEach((message) => {
    const author = membersById.get(message.author_id) || 'MEMBER';
    const reply = message.reply_to ? byId.get(message.reply_to) : null;
    const linkedDoc = message.document_id ? documents.find((doc) => doc.id === message.document_id) : null;
    const reactions = reactionRows.filter((reaction) => reaction.message_id === message.id);
    const grouped = [...new Set(reactions.map((reaction) => reaction.emoji))].map((emoji) => ({ emoji, count: reactions.filter((reaction) => reaction.emoji === emoji).length, mine: reactions.some((reaction) => reaction.emoji === emoji && reaction.user_id === currentUser.id) }));
    const article = document.createElement('article');
    article.className = 'well-message';
    article.innerHTML = `<div class="well-message-meta"><strong>${escapeHtml(author)}</strong><time>${escapeHtml(formatDate(message.created_at))}</time></div>${reply ? `<div class="well-quoted">↳ ${escapeHtml(membersById.get(reply.author_id) || 'MEMBER')}: ${escapeHtml(reply.body.slice(0,160))}</div>` : ''}<p class="well-message-body">${escapeHtml(message.body).replace(/\n/g,'<br>')}</p>${linkedDoc ? `<button class="well-document-link" type="button">▤ ${escapeHtml(linkedDoc.title)} ${message.revision_id ? '· RELEASE LINK' : '· DOCUMENT'}</button>` : ''}<div class="well-message-actions"><button class="well-reply-btn" type="button">REPLY</button><div class="well-reactions">${grouped.map((item) => `<button class="well-reaction ${item.mine ? 'mine' : ''}" type="button" data-emoji="${item.emoji}">${item.emoji} <span>${item.count}</span></button>`).join('')}${['👍','❤️','😂','🔥','🎯','👏','💡'].filter((emoji) => !grouped.some((item) => item.emoji === emoji)).map((emoji) => `<button class="well-reaction-add" type="button" data-emoji="${emoji}" aria-label="React with ${emoji}">${emoji}</button>`).join('')}</div></div>`;
    article.querySelector('.well-reply-btn').addEventListener('click', () => { wellReplyTo = message.id; ui.wellReplyingText.textContent = `Replying to ${author}: ${message.body.slice(0,90)}`; ui.wellReplying.classList.remove('hidden'); ui.wellInput.focus(); });
    article.querySelectorAll('[data-emoji]').forEach((button) => button.addEventListener('click', () => toggleWellReaction(message.id, button.dataset.emoji)));
    if (linkedDoc) article.querySelector('.well-document-link').addEventListener('click', async () => { await openDocument(linkedDoc.id); if (message.revision_id) { await loadRevisions(true); const linkedRelease = revisions.find((revision) => String(revision.id) === String(message.revision_id)); if (linkedRelease) viewRevision(linkedRelease); } });
    ui.wellMessages.append(article);
  });
  ui.wellMessages.scrollTop = ui.wellMessages.scrollHeight;
}
async function sendWellMessage(event) {
  event.preventDefault();
  const body = ui.wellInput.value.trim();
  if (!body) return;
  ui.wellSendBtn.disabled = true;
  const { error } = await supabase.from('archive_well_messages').insert({ author_id: currentUser.id, body, reply_to: wellReplyTo });
  ui.wellSendBtn.disabled = false;
  if (error) { setWellError(error.message); return; }
  ui.wellInput.value = '';
  clearWellReply();
  await loadWellMessages();
}
async function toggleWellReaction(messageId, emoji) {
  const existing = await supabase.from('archive_well_reactions').select('id').eq('message_id', messageId).eq('user_id', currentUser.id).eq('emoji', emoji).maybeSingle();
  if (existing.error) { setWellError(existing.error.message); return; }
  const result = existing.data
    ? await supabase.from('archive_well_reactions').delete().eq('id', existing.data.id)
    : await supabase.from('archive_well_reactions').insert({ message_id: messageId, user_id: currentUser.id, emoji });
  if (result.error) { setWellError(result.error.message); return; }
  await loadWellMessages();
}
async function shareWellDocument() {
  const documentId = ui.wellShareDocument.value;
  const doc = documents.find((item) => item.id === documentId && !item.trashed_at);
  if (!doc) { alert('Choose a document to share.'); return; }
  const { data: releases, error } = await supabase.from('archive_doc_revisions').select('id,version_label,release_items,release_notes').eq('document_id', doc.id).order('created_at', { ascending: false }).limit(20);
  if (error) { setWellError(error.message); return; }
  const release = (releases || []).find((item) => Array.isArray(item.release_items) && item.release_items.length);
  const label = release ? `Shared release ${release.version_label || ''} from ${doc.title}`.trim() : `Shared document: ${doc.title}`;
  const { error: sendError } = await supabase.from('archive_well_messages').insert({ author_id: currentUser.id, body: label, document_id: doc.id, revision_id: release?.id || null });
  if (sendError) { setWellError(sendError.message); return; }
  await loadWellMessages();
}
function setAuthMessage(message, kind = 'muted') { ui.authMessage.textContent = message; ui.authMessage.className = `small ${kind}`; }
function setDraftState(message, kind = '') { ui.draftState.textContent = message; ui.draftState.className = `draft-state ${kind}`; }
function formatDate(value) {
  if (!value) return '—';
  return new Intl.DateTimeFormat(undefined, { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', hour12: true }).format(new Date(value));
}
function memberName(id) { return membersById.get(id) || (id === currentUser?.id ? (currentMember?.display_name || 'YOU') : 'ARCHIVE MEMBER'); }
function escapeHtml(value) { return String(value ?? '').replace(/[&<>"']/g, (c) => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }
function setView(view) {
  selectedView = view;
  ui.welcomePanel.classList.toggle('hidden', view !== 'home');
  ui.editorWorkspace.classList.toggle('hidden', view !== 'library' || !activeDocument);
  ui.updatesPanel.classList.toggle('hidden', view !== 'updates');
  ui.wellPanel.classList.toggle('hidden', view !== 'well');
  ui.trashPanel = $('trashPanel');
  ui.trashPanel.classList.toggle('hidden', view !== 'trash');
  document.querySelectorAll('.nav-tab').forEach((tab) => { const current = tab.dataset.view === view; tab.classList.toggle('active', current); if (current) tab.setAttribute('aria-current', 'page'); else tab.removeAttribute('aria-current'); });
  ui.librarySidebar.classList.toggle('hidden', view === 'home' || view === 'updates' || view === 'well');
  ui.librarySidebar.classList.remove('dimmed');
  ui.workspaceGrid.classList.toggle('home-view', view === 'home');
  ui.workspaceGrid.classList.toggle('updates-view', view === 'updates');
  ui.workspaceGrid.classList.toggle('well-view', view === 'well');
  if (view === 'well') { loadWellMessages().catch((error) => setWellError(error.message)); populateWellShareOptions(); }
  if (view === 'updates') renderUpdates();
  // Views that hide the library sidebar must also release its grid column.
  const fullWidthView = view === 'home' || view === 'updates' || view === 'well';
  ui.workspaceGrid.style.display = fullWidthView ? 'grid' : '';
  ui.workspaceGrid.style.width = fullWidthView ? '100%' : '';
  ui.workspaceGrid.style.gridTemplateColumns = fullWidthView ? 'minmax(0, 1fr)' : '';
  if (view === 'trash') renderTrash();
}

function renderRoadmap() {
  if (!ui.updatesList) return;
  const section = document.createElement('section');
  section.className = 'roadmap-intro';
  section.innerHTML = '<div class="roadmap-kicker">THE ARCHIVE · PRODUCT DIRECTION</div><h2>A record of change.<br><em>Built to make progress visible.</em></h2><p>Our public development roadmap. It shows what has shipped, what is being built, and what we intend to explore next. Planned items are goals, not delivery promises.</p><div class="roadmap-principles"><span>PERSONAL DEVELOPMENT FIRST</span><span>MEMBER-OWNED RECORDS</span><span>IMMUTABLE RELEASES</span></div>';
  ui.updatesList.append(section);
  const releases = document.createElement('div');
  releases.className = 'roadmap-releases';
  WEBSITE_RELEASES.forEach((release) => {
    const card = document.createElement('article');
    card.className = `update-card roadmap-card ${release.status}`;
    const items = release.items.map((item) => `<li>${escapeHtml(item)}</li>`).join('');
    card.innerHTML = `<div class="update-top"><h3>${escapeHtml(release.version)} <span>· ${escapeHtml(release.codename)}</span></h3><span class="release-badge ${release.status}">${release.status === 'released' ? 'RELEASED' : release.status === 'in-progress' ? 'IN PROGRESS' : 'PLANNED'}</span><time>${escapeHtml(release.date)}</time></div><p>${escapeHtml(release.summary)}</p><ul>${items}</ul>`;
    releases.append(card);
  });
  ui.updatesList.append(releases);
}
function renderUpdates() {
  ui.updatesList.innerHTML = '';
  renderRoadmap();
  return;
  WEBSITE_RELEASES.forEach((release) => {
    const card = document.createElement('article');
    card.className = `update-card ${release.status}`;
    card.innerHTML = `<div class="update-top"><h3>${escapeHtml(release.version)} · ${escapeHtml(release.codename)}</h3><span class="release-badge ${release.status}">${release.status === 'released' ? 'RELEASED' : 'UPCOMING'}</span><time>${escapeHtml(release.date)}</time></div><p>${escapeHtml(release.summary)}</p><ul>${release.items.map((item) => `<li>${escapeHtml(item)}</li>`).join('')}</ul>`;
    ui.updatesList.append(card);
  });
}

async function syncRealtimeToken() {
  try {
    const { data } = await supabase.auth.getSession();
    session = data?.session || session;
    if (session?.access_token && supabase.realtime?.setAuth) await supabase.realtime.setAuth(session.access_token);
  } catch (error) { console.warn('Realtime token sync failed:', error); }
}

function markActivity() { activityAt = Date.now(); if (Date.now() - lastPresenceTrackAt > 5000) updatePresence(); }
function updatePresence() {
  if (!presenceChannel || !currentUser) return;
  lastPresenceTrackAt = Date.now();
  const idle = Date.now() - activityAt >= IDLE_AFTER_MS;
  presenceChannel.track({ userId: currentUser.id, name: currentMember?.display_name || currentUser.email, state: idle ? 'idle' : 'online', activityAt, seenAt: Date.now() }).catch(() => {});
  renderPresence();
}
function renderPresence() {
  if (!presenceChannel) return;
  const state = presenceChannel.presenceState();
  const byUser = new Map();
  Object.values(state).flat().forEach((peer) => {
    if (!peer?.userId) return;
    const prev = byUser.get(peer.userId);
    if (!prev || Number(peer.seenAt || 0) > Number(prev.seenAt || 0)) byUser.set(peer.userId, peer);
  });
  let online = 0, idle = 0;
  const list = [];
  byUser.forEach((peer) => {
    const stateName = Date.now() - Number(peer.activityAt || 0) >= IDLE_AFTER_MS ? 'idle' : (peer.state || 'online');
    if (stateName === 'idle') idle++; else online++;
    list.push({ name: peer.name || 'MEMBER', state: stateName });
  });
  const offline = Math.max(0, members.length - byUser.size);
  ui.presenceSummary.innerHTML = `${online ? `<span class="presence-dot online"></span> ${online} ONLINE` : ''}${idle ? `<span class="presence-dot idle"></span> ${idle} IDLE` : ''}<span class="presence-dot offline"></span> ${offline} OFFLINE`;
  ui.presenceMembers.innerHTML = list.map((peer) => `<span class="presence-member"><i class="presence-dot ${peer.state}"></i>${escapeHtml(peer.name)}</span>`).join('');
}
async function connectPresence() {
  await syncRealtimeToken();
  if (presenceChannel) { updatePresence(); return; }
  presenceChannel = supabase.channel('archive:presence', { config: { private: true, presence: { key: currentUser.id } } });
  presenceChannel.on('presence', { event: 'sync' }, renderPresence).on('presence', { event: 'join' }, renderPresence).on('presence', { event: 'leave' }, renderPresence);
  await new Promise((resolve) => {
    let done = false;
    const timer = setTimeout(() => { if (!done) { done = true; resolve(); } }, 9000);
    presenceChannel.subscribe((status) => {
      if (status === 'SUBSCRIBED' && !done) { done = true; clearTimeout(timer); updatePresence(); resolve(); }
    });
  });
  clearInterval(presenceHeartbeat);
  presenceHeartbeat = setInterval(updatePresence, 20_000);
}

function bytesToBase64(bytes) {
  let binary = '';
  for (let i = 0; i < bytes.length; i += 0x8000) binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(binary);
}
function base64ToBytes(value) {
  const binary = atob(value);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes;
}
function replaceYText(ytext, nextValue) {
  const previous = ytext.toString();
  if (previous === nextValue) return;
  let prefix = 0;
  while (prefix < Math.min(previous.length, nextValue.length) && previous[prefix] === nextValue[prefix]) prefix++;
  let suffix = 0;
  while (suffix < previous.length - prefix && suffix < nextValue.length - prefix && previous[previous.length - 1 - suffix] === nextValue[nextValue.length - 1 - suffix]) suffix++;
  const remove = previous.length - prefix - suffix;
  const insert = nextValue.slice(prefix, nextValue.length - suffix);
  if (remove) ytext.delete(prefix, remove);
  if (insert) ytext.insert(prefix, insert);
}
function renderCurrentDocument() {
  if (!active || viewingRevision) return;
  if (ui.docTitle.value !== active.titleText.toString()) ui.docTitle.value = active.titleText.toString();
  if (ui.docBody.value !== active.bodyText.toString()) ui.docBody.value = active.bodyText.toString();
  ui.characterCount.textContent = `${active.bodyText.length.toLocaleString()} / ${MAX_CHARS.toLocaleString()} characters`;
}
function markUnsavedDraft(state = active) {
  if (!state) return;
  state.hasUnsavedDraft = true;
  if (active === state) setDraftState('UNSAVED DRAFT · SYNCING', 'pending');
  clearTimeout(state.persistTimer);
  state.persistTimer = setTimeout(() => flushUpdates(state), 400);
}
function applyRemoteUpdate(state, encoded) {
  if (!state?.ydoc || !encoded) return;
  try {
    Y.applyUpdate(state.ydoc, base64ToBytes(encoded), REMOTE_ORIGIN);
  } catch (error) { console.error('Remote document update failed', error); }
}
async function fetchAllUpdates(documentId, state) {
  let offset = 0;
  while (true) {
    const { data, error } = await supabase.from('archive_doc_updates').select('id,update_data').eq('document_id', documentId).order('id', { ascending: true }).range(offset, offset + 999);
    if (error) throw error;
    (data || []).forEach((row) => Y.applyUpdate(state.ydoc, base64ToBytes(row.update_data), LOAD_ORIGIN));
    if (!data || data.length < 1000) break;
    offset += 1000;
  }
}
async function flushUpdates(state = active) {
  if (!state || !state.pendingUpdates.length) return true;
  clearTimeout(state.persistTimer);
  const batch = state.pendingUpdates.splice(0);
  const merged = Y.mergeUpdates(batch);
  const { error } = await supabase.from('archive_doc_updates').insert({ document_id: state.id, update_data: bytesToBase64(merged) });
  if (error) {
    state.pendingUpdates.unshift(...batch);
    console.error('Could not persist document updates', error);
    if (active === state) setDraftState('SYNC FAILED · RETRYING', 'error');
    clearTimeout(state.persistTimer);
    state.persistTimer = setTimeout(() => flushUpdates(state), 2500);
    return false;
  }
  if (Date.now() - (state.lastMetaTouchAt || 0) > 30_000) {
    state.lastMetaTouchAt = Date.now();
    supabase.from('archive_documents').update({ updated_at: new Date().toISOString() }).eq('id', state.id).then(({ error: touchError }) => { if (touchError) console.warn('Could not update document activity time:', touchError.message); });
  }
  if (active === state && !viewingRevision) setDraftState(state.hasUnsavedDraft ? 'UNSAVED DRAFT' : 'SAVED', state.hasUnsavedDraft ? 'pending' : 'ok');
  return true;
}
function attachDocListeners(state) {
  state.ydoc.on('update', (update, origin) => {
    if (origin === LOAD_ORIGIN) return;
    if (origin === REMOTE_ORIGIN) { if (active === state && !viewingRevision) renderCurrentDocument(); return; }
    if (origin !== LOCAL_ORIGIN || !state.ready) return;
    state.pendingUpdates.push(update.slice());
    const encoded = bytesToBase64(update);
    if (state.channel && state.subscribed) state.channel.send({ type: 'broadcast', event: 'yjs-update', payload: { update: encoded, sender: currentUser.id } }).catch(() => {});
    if (active === state) { renderCurrentDocument(); markUnsavedDraft(state); markActivity(); }
    else { state.hasUnsavedDraft = true; clearTimeout(state.persistTimer); state.persistTimer = setTimeout(() => flushUpdates(state), 400); }
  });
}
function waitForSubscription(channel, timeout = 15000) {
  return new Promise((resolve, reject) => {
    let settled = false;
    const timer = setTimeout(() => { if (!settled) { settled = true; reject(new Error('Realtime connection timed out.')); } }, timeout);
    channel.subscribe((status, error) => {
      if (status === 'SUBSCRIBED' && !settled) { settled = true; clearTimeout(timer); resolve(); }
      if (['CHANNEL_ERROR','TIMED_OUT','CLOSED'].includes(status) && !settled) { settled = true; clearTimeout(timer); reject(error || new Error(`Realtime ${status}`)); }
    });
  });
}
async function subscribeDocument(state, attempt = 0) {
  await syncRealtimeToken();
  if (state.channel) { try { await supabase.removeChannel(state.channel); } catch {} }
  const channel = supabase.channel(`archive:${state.id}`, { config: { private: true, broadcast: { ack: true, self: false } } });
  channel.on('broadcast', { event: 'yjs-update' }, ({ payload }) => { if (payload?.update) applyRemoteUpdate(state, payload.update); });
  channel.on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'archive_doc_updates', filter: `document_id=eq.${state.id}` }, (payload) => { if (payload?.new?.update_data) applyRemoteUpdate(state, payload.new.update_data); });
  channel.on('postgres_changes', { event: '*', schema: 'public', table: 'archive_doc_revisions', filter: `document_id=eq.${state.id}` }, () => { if (active === state) loadRevisions(true).catch(console.error); });
  state.channel = channel;
  try {
    await waitForSubscription(channel);
    state.subscribed = true;
  } catch (error) {
    state.subscribed = false;
    try { await supabase.removeChannel(channel); } catch {}
    state.channel = null;
    if (attempt < 2) { await new Promise((resolve) => setTimeout(resolve, 400)); return subscribeDocument(state, attempt + 1); }
    throw error;
  }
}

async function loadLibrary() {
  const [{ data: folderData, error: folderError }, { data: docData, error: docError }, { data: memberData, error: memberError }] = await Promise.all([
    supabase.from('archive_folders').select('*').order('name'),
    supabase.from('archive_documents').select('*').order('updated_at', { ascending: false }),
    supabase.from('archive_members').select('email,display_name,user_id'),
  ]);
  if (folderError) throw folderError;
  if (docError) throw docError;
  if (memberError) throw memberError;
  folders = folderData || [];
  documents = docData || [];
  members = memberData || [];
  membersById = new Map(members.filter((m) => m.user_id).map((m) => [m.user_id, m.display_name]));
  renderFolders();
  renderDocumentList();
  renderTrash();
  if (selectedFolderId && !folders.some((f) => f.id === selectedFolderId)) selectedFolderId = null;
}
async function ensureDefaultLifeChangelog() {
  const memberFolderName = (currentMember?.display_name || currentUser.email?.split('@')[0] || 'PERSONAL').trim().toUpperCase();
  let folder = folders.find((item) => item.created_by === currentUser.id && item.name.toUpperCase() === memberFolderName);
  if (!folder) {
    const { data, error } = await supabase.from('archive_folders').insert({ name: memberFolderName, created_by: currentUser.id }).select('*').single();
    if (error) throw new Error(`Could not create your starter folder: ${error.message}`);
    folder = data;
    folders = [...folders, folder];
  }

  // Adopt a member's pre-existing name-titled record instead of creating a duplicate.
  // Its Yjs updates and release history remain untouched.
  let existing = documents.find((doc) => doc.owner_id === currentUser.id && doc.title.toLowerCase() === 'my life changelog' && !doc.trashed_at);
  if (!existing) {
    const legacy = documents.find((doc) => doc.owner_id === currentUser.id && doc.title.trim().toUpperCase() === memberFolderName && !doc.trashed_at);
    if (legacy) {
      const { error } = await supabase.from('archive_documents').update({
        title: 'MY LIFE CHANGELOG',
        display_name: 'MY LIFE CHANGELOG',
        folder_id: folder.id,
        updated_at: new Date().toISOString(),
      }).eq('id', legacy.id).eq('owner_id', currentUser.id);
      if (error) throw new Error(`Could not convert your existing record into MY LIFE CHANGELOG: ${error.message}`);
      await loadLibrary();
      return;
    }
  } else {
    if (existing.folder_id !== folder.id) {
      const { error } = await supabase.from('archive_documents').update({ folder_id: folder.id, updated_at: new Date().toISOString() }).eq('id', existing.id).eq('owner_id', currentUser.id);
      if (error) throw new Error(`Could not place your starter document in your folder: ${error.message}`);
      await loadLibrary();
    }
    return;
  }

  const template = [
    '# MY LIFE CHANGELOG',
    '',
    '*A version-controlled record of personal development, habits, discipline, and lifestyle changes.*',
    '',
    '## Purpose',
    '',
    'This document records my personal evolution. Each release documents changes I have made, tested, maintained, or withdrawn. Published releases are immutable; corrections belong in a later release.',
    '',
    '## Change categories',
    '',
    '- **Added** — New habits, routines, and commitments.',
    '- **Changed** — Existing habits or routines that have been modified.',
    '- **Removed** — Behaviours, habits, or distractions I have eliminated.',
    '',
    '## Implementation statuses',
    '',
    '- **Planning** — Intended, but not yet implemented.',
    '- **Testing** — Currently being experimented with.',
    '- **Released** — Implemented and officially adopted.',
    '- **Stable** — Consistently maintained over time.',
    '- **Reverted** — Previously adopted, then withdrawn.',
    '',
    '## Release notes',
    '',
    'Use a version number and a clear title for each release. Record the reason for the change, what happened, and any useful evidence. Do not rewrite earlier releases.',
    '',
    '## First release',
    '',
    'Start with **V1.0 — Foundation** when ready. Add only changes that accurately describe your own experience.',
    '',
    '---',
    '',
    '*This is a starter template. Replace or expand it with your own record; nothing is pre-filled as a claim about your habits.*',
  ].join('\n');
  const { data: created, error } = await supabase.from('archive_documents').insert({
    title: 'MY LIFE CHANGELOG', display_name: 'MY LIFE CHANGELOG',
    owner_id: currentUser.id, folder_id: folder.id, status: 'active',
  }).select('*').single();
  if (error) throw new Error(`Could not create your starter document: ${error.message}`);
  const starter = new Y.Doc();
  starter.getText('title').insert(0, 'MY LIFE CHANGELOG');
  starter.getText('body').insert(0, template);
  const encoded = bytesToBase64(Y.encodeStateAsUpdate(starter));
  const { error: updateError } = await supabase.from('archive_doc_updates').insert({ document_id: created.id, update_data: encoded });
  starter.destroy();
  if (updateError) {
    await supabase.from('archive_documents').delete().eq('id', created.id).eq('owner_id', currentUser.id);
    throw new Error(`Your starter document could not be initialized safely: ${updateError.message}`);
  }
  await loadLibrary();
}
function updateBulkSelectionBar() {
  const ownedDocs = [...selectedDocumentIds].filter((id) => documents.some((doc) => doc.id === id && doc.owner_id === currentUser?.id && !doc.trashed_at));
  const ownedFolders = [...selectedFolderIds].filter((id) => folders.some((folder) => folder.id === id && folder.created_by === currentUser?.id));
  const total = ownedDocs.length + ownedFolders.length;
  ui.folderSelectionToolbar.classList.toggle('hidden', total === 0);
  ui.bulkSelectionSummary.textContent = `${total} SELECTED · ${ownedDocs.length} DOCS · ${ownedFolders.length} FOLDERS`;
  ui.bulkTrashDocsBtn.disabled = ownedDocs.length === 0;
  ui.bulkDeleteFoldersBtn.disabled = ownedFolders.length === 0;
}
function clearBulkSelection() {
  selectedDocumentIds.clear();
  selectedFolderIds.clear();
  renderFolders();
  renderDocumentList();
}
function renderFolders() {
  ui.folderList.innerHTML = '';
  ui.folderCount.textContent = folders.length;
  folders.forEach((folder) => {
    const count = documents.filter((d) => d.folder_id === folder.id && !d.trashed_at).length;
    const row = document.createElement('div');
    row.className = `folder-row ${selectedFolderId === folder.id ? 'selected' : ''}`;
    const checkbox = document.createElement('input');
    checkbox.type = 'checkbox'; checkbox.className = 'bulk-select-checkbox';
    checkbox.checked = selectedFolderIds.has(folder.id);
    checkbox.disabled = folder.created_by !== currentUser?.id;
    checkbox.setAttribute('aria-label', `Select folder ${folder.name} for bulk deletion`);
    checkbox.addEventListener('change', () => { checkbox.checked ? selectedFolderIds.add(folder.id) : selectedFolderIds.delete(folder.id); updateBulkSelectionBar(); });
    const button = document.createElement('button');
    button.type = 'button'; button.className = 'folder-open-button';
    button.innerHTML = `<span class="folder-icon">▰</span><span>${escapeHtml(folder.name)}</span><small>${count}</small>`;
    button.addEventListener('click', () => { selectedFolderId = folder.id; renderFolders(); renderDocumentList(); ui.newDocumentBtn.disabled = false; });
    row.append(checkbox, button);
    ui.folderList.append(row);
  });
  ui.renameFolderBtn.disabled = !selectedFolderId;
  ui.deleteFolderBtn.disabled = !selectedFolderId;
  ui.newDocumentBtn.disabled = !selectedFolderId;
  updateBulkSelectionBar();
}
function renderDocumentList() {
  const query = ui.documentSearch.value.trim().toLowerCase();
  const list = documents.filter((doc) => !doc.trashed_at && doc.folder_id === selectedFolderId && (!query || doc.title.toLowerCase().includes(query)));
  ui.documentCount.textContent = list.length;
  ui.documentList.innerHTML = '';
  if (!selectedFolderId) { ui.documentList.innerHTML = '<div class="empty-state">Create or select a folder.</div>'; updateBulkSelectionBar(); return; }
  if (!list.length) { ui.documentList.innerHTML = '<div class="empty-state">No documents here yet.</div>'; updateBulkSelectionBar(); return; }
  list.forEach((doc) => {
    const row = document.createElement('div');
    row.className = `document-row ${activeDocumentId === doc.id ? 'selected' : ''}`;
    const checkbox = document.createElement('input');
    checkbox.type = 'checkbox'; checkbox.className = 'bulk-select-checkbox';
    checkbox.checked = selectedDocumentIds.has(doc.id);
    checkbox.disabled = doc.owner_id !== currentUser?.id;
    checkbox.setAttribute('aria-label', `Select document ${doc.title} for Trash`);
    checkbox.addEventListener('change', () => { checkbox.checked ? selectedDocumentIds.add(doc.id) : selectedDocumentIds.delete(doc.id); updateBulkSelectionBar(); });
    const button = document.createElement('button');
    button.type = 'button'; button.className = 'document-open-button';
    button.innerHTML = `<span class="document-icon">▤</span><span class="document-row-copy"><strong>${escapeHtml(doc.title)}</strong><small>${escapeHtml(memberName(doc.owner_id))}${doc.status === 'archived' ? ' · ARCHIVED' : ''}</small></span>`;
    button.addEventListener('click', () => openDocument(doc.id));
    row.append(checkbox, button);
    ui.documentList.append(row);
  });
  updateBulkSelectionBar();
}
async function bulkMoveDocumentsToTrash() {
  const selected = [...selectedDocumentIds].map((id) => documents.find((doc) => doc.id === id)).filter((doc) => doc && doc.owner_id === currentUser?.id && !doc.trashed_at);
  if (!selected.length) return;
  if (!confirm(`Move ${selected.length} selected document(s) to Trash? You can restore them later.`)) return;
  for (const doc of selected) {
    const state = docStates.get(doc.id);
    if (state && !await flushUpdates(state)) { alert(`The latest edits in “${doc.title}” have not synced. No documents were moved to Trash.`); return; }
  }
  const ids = selected.map((doc) => doc.id);
  const now = new Date().toISOString();
  const { data, error } = await supabase.from('archive_documents').update({ trashed_at: now, updated_at: now }).in('id', ids).eq('owner_id', currentUser.id).is('trashed_at', null).select('id');
  if (error) { alert(`Could not move selected documents to Trash: ${error.message}`); return; }
  const moved = new Set((data || []).map((row) => row.id));
  if (activeDocumentId && moved.has(activeDocumentId)) {
    activeDocument = null; activeDocumentId = null; active = null; viewingRevision = null;
    ui.editorWorkspace.classList.add('hidden'); ui.welcomePanel.classList.remove('hidden');
  }
  moved.forEach((id) => { const state = docStates.get(id); if (state?.channel) supabase.removeChannel(state.channel); if (state) { state.ydoc.destroy(); docStates.delete(id); } });
  clearBulkSelection();
  await loadLibrary();
  setView('library');
  if (moved.size !== ids.length) alert(`${moved.size} of ${ids.length} documents were moved. Items you do not own or that changed state were left untouched.`);
}
async function bulkDeleteEmptyFolders() {
  const selected = [...selectedFolderIds].map((id) => folders.find((folder) => folder.id === id)).filter((folder) => folder && folder.created_by === currentUser?.id);
  if (!selected.length) return;
  const empty = selected.filter((folder) => !documents.some((doc) => doc.folder_id === folder.id));
  const blocked = selected.length - empty.length;
  if (!empty.length) { alert('None of the selected folders are empty. Move or remove their documents before deleting the folders.'); return; }
  if (!confirm(`Permanently delete ${empty.length} empty folder(s)?${blocked ? ` ${blocked} non-empty folder(s) will be kept.` : ''}`)) return;
  const ids = empty.map((folder) => folder.id);
  const { data, error } = await supabase.from('archive_folders').delete().in('id', ids).eq('created_by', currentUser.id).select('id');
  if (error) { alert(`Could not delete selected folders: ${error.message}`); return; }
  const deleted = new Set((data || []).map((row) => row.id));
  if (selectedFolderId && deleted.has(selectedFolderId)) selectedFolderId = null;
  clearBulkSelection();
  await loadLibrary();
  if (blocked || deleted.size !== empty.length) alert(`${deleted.size} empty folders deleted. Non-empty folders and folders you do not own were kept.`);
}
function renderTrash() {
  if (!ui.trashList) return;
  const trashed = documents.filter((doc) => doc.trashed_at && doc.owner_id === currentUser?.id);
  ui.trashCount.textContent = trashed.length;
  ui.trashList.innerHTML = '';
  if (!trashed.length) { ui.trashList.innerHTML = '<div class="empty-state">Your trash is empty.</div>'; return; }
  trashed.forEach((doc) => {
    const row = document.createElement('article');
    row.className = 'trash-row';
    row.innerHTML = `<div><strong>${escapeHtml(doc.title)}</strong><small>${escapeHtml(folderName(doc.folder_id))} · moved ${formatDate(doc.trashed_at)}</small></div><div class="trash-actions"><button class="quiet restore-doc">RESTORE</button><button class="quiet danger-text delete-doc">DELETE PERMANENTLY</button></div>`;
    row.querySelector('.restore-doc').addEventListener('click', () => restoreTrashedDocument(doc));
    row.querySelector('.delete-doc').addEventListener('click', () => permanentlyDeleteDocument(doc));
    ui.trashList.append(row);
  });
}
function folderName(id) { return folders.find((f) => f.id === id)?.name || 'Unknown folder'; }
function renderDocumentHeader() {
  if (!activeDocument) return;
  const folder = folderName(activeDocument.folder_id);
  ui.documentBreadcrumb.textContent = `LIBRARY / ${folder.toUpperCase()}`;
  ui.documentName.value = activeDocument.title;
  ui.documentOwner.textContent = `OWNER · ${memberName(activeDocument.owner_id)}`;
  ui.documentStatus.textContent = activeDocument.status.toUpperCase();
  ui.documentStatus.className = `status-pill ${activeDocument.status}`;
  ui.documentUpdated.textContent = `UPDATED · ${formatDate(activeDocument.updated_at)}`;
  ui.archiveDocumentBtn.textContent = activeDocument.status === 'archived' ? 'REACTIVATE' : 'ARCHIVE';
  ui.moveFolderSelect.innerHTML = folders.map((f) => `<option value="${f.id}">${escapeHtml(f.name)}</option>`).join('');
  ui.moveFolderSelect.value = activeDocument.folder_id;
  const inTrash = !!activeDocument.trashed_at;
  ui.moveFolderSelect.disabled = !isOwner || inTrash;
  ui.documentName.disabled = !isOwner || inTrash;
  ui.archiveDocumentBtn.disabled = !isOwner || inTrash;
  ui.trashDocumentBtn.disabled = !isOwner || inTrash;
  ui.readOnlyNotice.textContent = inTrash
    ? 'IN TRASH · This document is read-only until it is restored.'
    : 'READ ONLY · Only the document owner can make changes or publish releases.';
  ui.readOnlyNotice.classList.toggle('hidden', isOwner && !inTrash);
  ui.archivedNotice.classList.toggle('hidden', activeDocument.status !== 'archived' || inTrash);
  const editable = isOwner && activeDocument.status === 'active' && !inTrash;
  ui.docTitle.readOnly = !editable;
  ui.docBody.readOnly = !editable;
  ui.openReleaseComposerBtn.disabled = !editable;
  ui.deleteAllReleasesBtn.disabled = !isOwner;
  ui.documentName.title = isOwner ? 'Rename document' : 'Document owner controls this name';
}

async function createFolder() {
  const name = window.prompt('Name the shared folder:');
  if (name === null || !name.trim()) return;
  const { data, error } = await supabase.from('archive_folders').insert({ name: name.trim(), created_by: currentUser.id }).select('*').single();
  if (error) { alert(`Could not create folder: ${error.message}`); return; }
  await loadLibrary();
  selectedFolderId = data.id;
  renderFolders(); renderDocumentList();
}
async function renameFolder() {
  const folder = folders.find((f) => f.id === selectedFolderId);
  if (!folder) return;
  const name = window.prompt('Rename shared folder:', folder.name);
  if (name === null || !name.trim() || name.trim() === folder.name) return;
  const { error } = await supabase.from('archive_folders').update({ name: name.trim(), updated_at: new Date().toISOString() }).eq('id', folder.id);
  if (error) { alert(`Could not rename folder: ${error.message}`); return; }
  await loadLibrary();
}
async function deleteFolder() {
  const folder = folders.find((f) => f.id === selectedFolderId);
  if (!folder) return;
  if (folder.created_by !== currentUser?.id) { alert('Only the folder owner can delete this folder.'); return; }
  if (documents.some((d) => d.folder_id === folder.id)) { alert('This folder is not empty. Move or permanently delete its documents first.'); return; }
  if (!confirm(`Delete the empty folder “${folder.name}”?`)) return;
  const { error } = await supabase.from('archive_folders').delete().eq('id', folder.id).eq('created_by', currentUser.id);
  if (error) { alert(`Could not delete folder: ${error.message}`); return; }
  selectedFolderId = null;
  await loadLibrary();
  setView('library');
}
async function createDocument() {
  if (!selectedFolderId) return;
  const title = window.prompt('Name the new document:', 'LIFE CHANGELOG');
  if (title === null || !title.trim()) return;
  const { data, error } = await supabase.from('archive_documents').insert({ title: title.trim(), display_name: title.trim(), owner_id: currentUser.id, folder_id: selectedFolderId, status: 'active' }).select('*').single();
  if (error) { alert(`Could not create document: ${error.message}`); return; }
  await loadLibrary();
  await openDocument(data.id);
}
async function updateDocument(fields, successMessage = '') {
  if (!activeDocument || !isOwner || activeDocument.trashed_at) return false;
  const { data, error } = await supabase.from('archive_documents').update({ ...fields, updated_at: new Date().toISOString() }).eq('id', activeDocument.id).select('*').single();
  if (error) { alert(`Could not update document: ${error.message}`); return false; }
  activeDocument = data;
  documents = documents.map((doc) => doc.id === data.id ? data : doc);
  renderDocumentHeader(); renderFolders(); renderDocumentList();
  if (successMessage) setDraftState(successMessage, 'ok');
  return true;
}
async function moveDocument(folderId) {
  if (!isOwner || !activeDocument || folderId === activeDocument.folder_id) return;
  if (!await updateDocument({ folder_id: folderId }, 'MOVED')) ui.moveFolderSelect.value = activeDocument.folder_id;
}
async function toggleDocumentArchive() {
  if (!isOwner || !activeDocument || activeDocument.trashed_at) return;
  const next = activeDocument.status === 'archived' ? 'active' : 'archived';
  if (next === 'archived' && !confirm(`Archive “${activeDocument.title}”? It will become read-only until reactivated.`)) return;
  if (next === 'archived' && !await flushUpdates(active)) { alert('The latest edits have not synced yet. Try archiving again when sync succeeds.'); return; }
  await updateDocument({ status: next });
  if (activeDocument.status === 'archived') { ui.docTitle.readOnly = true; ui.docBody.readOnly = true; ui.openReleaseComposerBtn.disabled = true; }
  else renderDocumentHeader();
}
async function moveDocumentToTrash() {
  if (!isOwner || !activeDocument || activeDocument.trashed_at) return;
  if (!confirm(`Move “${activeDocument.title}” to Trash? You can restore it later.`)) return;
  const docId = activeDocument.id;
  if (!await flushUpdates(active)) { alert('The latest edits have not synced yet. The document was not moved to Trash. Try again when sync succeeds.'); return; }
  const { error } = await supabase.from('archive_documents').update({ trashed_at: new Date().toISOString(), updated_at: new Date().toISOString() }).eq('id', docId);
  if (error) { alert(`Could not move document to Trash: ${error.message}`); return; }
  activeDocument = null; activeDocumentId = null; active = null; viewingRevision = null;
  ui.editorWorkspace.classList.add('hidden'); ui.welcomePanel.classList.remove('hidden');
  await loadLibrary(); setView('library');
}
async function restoreTrashedDocument(doc) {
  if (!confirm(`Restore “${doc.title}” to ${folderName(doc.folder_id)}?`)) return;
  const { error } = await supabase.from('archive_documents').update({ trashed_at: null, updated_at: new Date().toISOString() }).eq('id', doc.id);
  if (error) { alert(`Could not restore document: ${error.message}`); return; }
  selectedFolderId = doc.folder_id;
  await loadLibrary(); renderFolders(); renderDocumentList(); renderTrash(); setView('library');
}
async function permanentlyDeleteDocument(doc) {
  if (!confirm(`Permanently delete “${doc.title}” and all its document updates and releases?`)) return;
  if (!confirm(`FINAL CONFIRMATION: permanently delete “${doc.title}”? This cannot be undone.`)) return;
  const { error } = await supabase.from('archive_documents').delete().eq('id', doc.id);
  if (error) { alert(`Could not permanently delete document: ${error.message}`); return; }
  const state = docStates.get(doc.id);
  if (state) { if (state.channel) await supabase.removeChannel(state.channel); state.ydoc.destroy(); docStates.delete(doc.id); }
  await loadLibrary(); renderTrash();
}

async function openDocument(documentId) {
  if (isSwitchingDoc) return;
  const doc = documents.find((item) => item.id === documentId);
  if (!doc || doc.trashed_at) return;
  isSwitchingDoc = true;
  try {
    if (active && active.id !== documentId) await flushUpdates(active);
    activeDocument = doc;
    activeDocumentId = documentId;
    isOwner = doc.owner_id === currentUser.id;
    selectedFolderId = doc.folder_id;
    viewingRevision = null;
    ui.revisionPreview.classList.add('hidden');
    ui.historyPanel.classList.add('hidden');
    ui.releaseComposer.classList.add('hidden');
    renderDocumentHeader();
    ui.welcomePanel.classList.add('hidden');
    ui.editorWorkspace.classList.remove('hidden');
    setView('library');
    renderFolders(); renderDocumentList();

    let state = docStates.get(documentId);
    if (!state) {
      const ydoc = new Y.Doc();
      state = { id: documentId, ydoc, titleText: ydoc.getText('title'), bodyText: ydoc.getText('body'), channel: null, subscribed: false, loadedOnce: false, pendingUpdates: [], persistTimer: null, ready: false, hasUnsavedDraft: false, lastMetaTouchAt: 0 };
      docStates.set(documentId, state);
      attachDocListeners(state);
    }
    active = state;
    ui.docTitle.value = state.titleText.toString();
    ui.docBody.value = state.bodyText.toString();
    ui.docTitle.disabled = true; ui.docBody.disabled = true;
    setDraftState('CONNECTING', 'pending');
    if (!state.subscribed) {
      await subscribeDocument(state);
      if (!state.loadedOnce) { await fetchAllUpdates(documentId, state); state.loadedOnce = true; }
      state.ready = true;
    } else { state.ready = true; await syncRealtimeToken(); }
    renderCurrentDocument();
    renderDocumentHeader();
    ui.docTitle.disabled = false; ui.docBody.disabled = false;
    await loadRevisions(true);
    setDraftState(state.hasUnsavedDraft ? 'UNSAVED DRAFT' : 'SAVED', state.hasUnsavedDraft ? 'pending' : 'ok');
    ui.documentUpdated.textContent = `UPDATED · ${formatDate(activeDocument.updated_at)}`;
    updatePresence();
  } catch (error) {
    console.error('Could not open document', error);
    setDraftState('CONNECTION ERROR', 'error');
    alert(`Could not open document: ${error.message || error}`);
  } finally { isSwitchingDoc = false; }
}
function applyEditorInput(field) {
  if (!active || !active.ready || !isOwner || activeDocument?.status === 'archived' || activeDocument?.trashed_at || viewingRevision) return;
  const input = field === 'title' ? ui.docTitle : ui.docBody;
  const value = input.value;
  const ytext = field === 'title' ? active.titleText : active.bodyText;
  if (field === 'body' && value.length > MAX_CHARS) { input.value = ytext.toString(); setDraftState('200,000 CHARACTER LIMIT', 'error'); return; }
  active.ydoc.transact(() => replaceYText(ytext, value), LOCAL_ORIGIN);
  if (field === 'body') ui.characterCount.textContent = `${value.length.toLocaleString()} / ${MAX_CHARS.toLocaleString()} characters`;
}

function renderReleaseItemRow(item = {}) {
  const row = document.createElement('div');
  row.className = 'release-item-row';
  row.innerHTML = `<select class="item-category" aria-label="Change category"><option value="Added">Added</option><option value="Changed">Changed</option><option value="Removed">Removed</option></select><input class="item-description" type="text" placeholder="Describe the change…" aria-label="Change description" /><select class="item-status" aria-label="Progress status"><option>Planning</option><option>Testing</option><option>Stable</option><option>Released</option><option>Reverted</option></select><button class="remove-item" type="button" title="Remove item">×</button>`;
  row.querySelector('.item-category').value = item.category || 'Added';
  row.querySelector('.item-description').value = item.description || '';
  row.querySelector('.item-status').value = item.status || 'Released';
  row.querySelector('.remove-item').addEventListener('click', () => row.remove());
  ui.releaseItemsEditor.append(row);
}
function openReleaseComposer() {
  if (!isOwner || !activeDocument || activeDocument.status !== 'active' || activeDocument.trashed_at) return;
  ui.releaseComposer.classList.remove('hidden');
  ui.releaseVersion.value = '';
  ui.releaseTitle.value = '';
  ui.releaseStatus.value = 'beta';
  ui.releaseNotes.value = '';
  ui.releaseItemsEditor.innerHTML = '';
  renderReleaseItemRow({ category: 'Added', status: 'Released' });
  ui.releaseComposer.scrollIntoView({ behavior: 'smooth', block: 'start' });
}
function collectReleaseItems() {
  return Array.from(ui.releaseItemsEditor.querySelectorAll('.release-item-row')).map((row) => ({
    category: row.querySelector('.item-category').value,
    description: row.querySelector('.item-description').value.trim(),
    status: row.querySelector('.item-status').value,
  })).filter((item) => item.description);
}
function releaseCounts(items) {
  const categories = { Added: 0, Changed: 0, Removed: 0 };
  const statuses = { Planning: 0, Testing: 0, Stable: 0, Released: 0, Reverted: 0 };
  items.forEach((item) => { if (categories[item.category] !== undefined) categories[item.category]++; if (statuses[item.status] !== undefined) statuses[item.status]++; });
  return { categories, statuses, total: items.length };
}
function renderReleaseDetails(revision) {
  const items = Array.isArray(revision.release_items) ? revision.release_items : [];
  const counts = releaseCounts(items);
  const categoryHtml = ['Added','Changed','Removed'].map((category) => {
    const subset = items.filter((item) => item.category === category);
    if (!subset.length) return '';
    return `<section class="release-category"><h4>${category} <span>${subset.length}</span></h4>${subset.map((item) => `<div class="release-bullet"><span>•</span><p>${escapeHtml(item.description)}</p><b class="item-status-badge ${['Planning','Testing','Stable','Released','Reverted'].includes(item.status) ? item.status.toLowerCase() : 'planning'}">${escapeHtml(item.status)}</b></div>`).join('')}</section>`;
  }).join('');
  const statuses = Object.entries(counts.statuses).filter(([, count]) => count).map(([name, count]) => `<span>${name} <b>${count}</b></span>`).join('');
  return `<div class="release-counts"><span>ADDED ${counts.categories.Added}</span><span>CHANGED ${counts.categories.Changed}</span><span>REMOVED ${counts.categories.Removed}</span><span>${counts.total} TOTAL</span></div><div class="status-counts">${statuses}</div>${categoryHtml || '<p class="muted">No individual change items recorded.</p>'}<div class="release-notes"><h4>Release notes</h4><p>${escapeHtml(revision.release_notes || 'No release notes.')}</p></div><div class="release-snapshot-actions"><button class="quiet view-snapshot">VIEW SNAPSHOT</button>${isOwner ? '<button class="quiet restore-snapshot">RESTORE AS NEW RELEASE</button><button class="quiet danger-text delete-release">DELETE RELEASE</button>' : ''}</div>`;
}
async function loadRevisions(reset = true) {
  if (!activeDocumentId) return;
  if (reset) {
    revisionRequestId++;
    revisions = [];
    revisionOffset = 0;
    revisionHasMore = true;
    revisionLoading = false;
  } else if (revisionLoading || !revisionHasMore) return;
  const requestId = revisionRequestId;
  const documentId = activeDocumentId;
  revisionLoading = true;
  if (ui.loadMoreReleasesBtn) {
    ui.loadMoreReleasesBtn.disabled = true;
    ui.loadMoreReleasesBtn.textContent = 'LOADING RELEASES…';
    ui.loadMoreReleasesBtn.classList.remove('hidden');
  }
  try {
    const { data, error } = await supabase.from('archive_doc_revisions')
      .select('id,document_id,author_id,version_label,title,content,kind,restore_of,created_at,release_status,release_notes,release_items')
      .eq('document_id', documentId).order('created_at', { ascending: false }).order('id', { ascending: false })
      .range(revisionOffset, revisionOffset + PAGE_SIZE - 1);
    if (error) throw error;
    if (requestId !== revisionRequestId || documentId !== activeDocumentId) return;
    const rows = data || [];
    const known = new Set(revisions.map((r) => String(r.id)));
    revisions.push(...rows.filter((r) => !known.has(String(r.id))));
    revisionOffset += rows.length;
    revisionHasMore = rows.length === PAGE_SIZE;
    ui.releaseCount.textContent = String(revisions.length) + (revisionHasMore ? '+' : '');
    renderHistory();
  } finally {
    if (requestId === revisionRequestId) {
      revisionLoading = false;
      if (ui.loadMoreReleasesBtn) {
        ui.loadMoreReleasesBtn.classList.toggle('hidden', !revisionHasMore);
        ui.loadMoreReleasesBtn.disabled = false;
        ui.loadMoreReleasesBtn.textContent = 'LOAD OLDER RELEASES';
      }
    }
  }
}
function renderHistory() {
  ui.historyList.innerHTML = '';
  if (!revisions.length) { ui.historyList.innerHTML = '<div class="empty-state">No releases yet. Publish the first version when this document is ready.</div>'; return; }
  revisions.forEach((revision) => {
    const card = document.createElement('article');
    card.className = 'release-card';
    const status = revision.release_status || 'released';
    card.innerHTML = `<button class="release-card-head" type="button"><span class="release-chevron">›</span><span class="release-card-title">${escapeHtml(revision.version_label || revision.title || 'Untitled release')}</span><span class="release-badge ${status}">${status.toUpperCase()}</span><small>${escapeHtml(memberName(revision.author_id))} · ${formatDate(revision.created_at)}</small></button><div class="release-card-body hidden">${renderReleaseDetails(revision)}</div>`;
    const body = card.querySelector('.release-card-body');
    card.querySelector('.release-card-head').addEventListener('click', () => { body.classList.toggle('hidden'); card.classList.toggle('expanded', !body.classList.contains('hidden')); });
    body.querySelector('.view-snapshot').addEventListener('click', () => viewRevision(revision));
    const restore = body.querySelector('.restore-snapshot');
    if (restore) restore.addEventListener('click', () => restoreRevision(revision));
    const del = body.querySelector('.delete-release');
    if (del) del.addEventListener('click', () => deleteRevision(revision));
    ui.historyList.append(card);
  });
}
function viewRevision(revision) {
  viewingRevision = revision;
  ui.docTitle.value = revision.title || '';
  ui.docBody.value = revision.content || '';
  ui.docTitle.readOnly = true; ui.docBody.readOnly = true;
  ui.openReleaseComposerBtn.disabled = true;
  ui.revisionPreview.classList.remove('hidden');
  ui.revisionPreview.innerHTML = `<span>VIEWING IMMUTABLE SNAPSHOT · ${escapeHtml(revision.version_label || 'UNTITLED')}</span><button id="backCurrentBtn" class="quiet">BACK TO CURRENT</button>`;
  $('backCurrentBtn').addEventListener('click', leaveRevisionView);
  ui.characterCount.textContent = `${(revision.content || '').length.toLocaleString()} / ${MAX_CHARS.toLocaleString()} characters`;
}
function leaveRevisionView() {
  viewingRevision = null;
  ui.revisionPreview.classList.add('hidden');
  renderDocumentHeader();
  renderCurrentDocument();
}
async function restoreRevision(revision) {
  if (!isOwner || activeDocument?.status !== 'active' || activeDocument?.trashed_at) return;
  if (!confirm(`Load “${revision.version_label || revision.title}” into the current draft? The original release will remain unchanged.`)) return;
  active.ydoc.transact(() => {
    replaceYText(active.titleText, revision.title || '');
    replaceYText(active.bodyText, revision.content || '');
  }, LOCAL_ORIGIN);
  leaveRevisionView();
  openReleaseComposer();
  ui.releaseTitle.value = `Restored · ${revision.version_label || revision.title || 'Previous release'}`;
  ui.releaseNotes.value = `A new release based on the previous snapshot ${revision.version_label || ''}. The original release remains unchanged.`;
  ui.releaseItemsEditor.innerHTML = '';
  renderReleaseItemRow({ category: 'Changed', description: `Restored the content of ${revision.version_label || 'a previous release'} as a new release.`, status: 'Released' });
}
async function deleteRevision(revision) {
  if (!isOwner || !confirm(`Delete release “${revision.version_label || revision.title}”? This cannot be undone.`)) return;
  const { error } = await supabase.from('archive_doc_revisions').delete().eq('id', revision.id);
  if (error) { alert(`Could not delete release: ${error.message}`); return; }
  await loadRevisions(true);
}
async function deleteAllRevisions() {
  if (!isOwner || !activeDocument) return;
  if (!confirm(`Delete every release belonging to “${activeDocument.title}”? The current document content will remain.`)) return;
  if (!confirm(`FINAL CONFIRMATION: permanently delete ALL releases for “${activeDocument.title}”? The current document content will remain. This cannot be undone.`)) return;
  const { error } = await supabase.from('archive_doc_revisions').delete().eq('document_id', activeDocument.id);
  if (error) { alert(`Could not delete releases: ${error.message}`); return; }
  viewingRevision = null; ui.revisionPreview.classList.add('hidden');
  await loadRevisions(true);
}
async function publishRelease() {
  if (!isOwner || !activeDocument || activeDocument.status !== 'active' || activeDocument.trashed_at || !active?.ready) return;
  const version = ui.releaseVersion.value.trim().replace(/^v/i, 'V');
  const title = ui.releaseTitle.value.trim();
  const items = collectReleaseItems();
  if (!version || !title) { alert('Enter both a version number and a release name.'); return; }
  if (!/^V\d+(?:\.\d+){0,2}(?:[-+][A-Za-z0-9.-]+)?$/i.test(version)) { alert('Use a version such as V1.0, V1.1, or V2.0.'); return; }
  if (!items.length) { alert('Add at least one change item with a description.'); return; }
  if (!await flushUpdates(active)) { alert('The current document has not synced yet. Try again when the sync indicator is SAVED.'); return; }
  const { data, error } = await supabase.from('archive_doc_revisions').insert({
    document_id: active.id, version_label: `${version} — ${title}`, title: active.titleText.toString(), content: active.bodyText.toString(),
    kind: 'checkpoint', release_status: ui.releaseStatus.value, release_notes: ui.releaseNotes.value.trim(), release_items: items,
  }).select('id').single();
  if (error) { alert(`Could not publish release: ${error.message}`); return; }
  active.hasUnsavedDraft = false;
  ui.releaseComposer.classList.add('hidden');
  await loadRevisions(true);
  setDraftState('RELEASE PUBLISHED', 'ok');
}

function renderTrashPanelPlaceholder() { /* Trash is rendered in the library recovery view. */ }
async function setupLibraryRealtime() {
  if (libraryChannel) { try { await supabase.removeChannel(libraryChannel); } catch {} }
  // This Supabase project accepts private Realtime channels only. Refresh the
  // member JWT before subscribing so Realtime can authorize the private channel.
  await syncRealtimeToken();
  libraryChannel = supabase.channel('archive:library', { config: { private: true } });
  libraryChannel.on('postgres_changes', { event: '*', schema: 'public', table: 'archive_folders' }, async () => { await loadLibrary().catch(console.error); });
  libraryChannel.on('postgres_changes', { event: '*', schema: 'public', table: 'archive_documents' }, async (payload) => {
    await loadLibrary().catch(console.error);
    if (activeDocument && payload?.new?.id === activeDocument.id) {
      activeDocument = documents.find((d) => d.id === activeDocument.id) || activeDocument;
      isOwner = activeDocument.owner_id === currentUser.id;
      renderDocumentHeader();
      if (activeDocument.trashed_at) setDraftState('IN TRASH · RESTORE TO SYNC', 'error');
    }
  });
  await waitForSubscription(libraryChannel, 12000).catch((error) => console.warn('Library Realtime unavailable; manual refresh still works.', error));
}
async function enterWorkspace(user) {
  session = (await supabase.auth.getSession()).data.session;
  currentUser = user;
  const { data: memberRows, error } = await supabase.from('archive_members').select('email,display_name,user_id');
  if (error) throw error;
  currentMember = (memberRows || []).find((m) => m.user_id === user.id || m.email.toLowerCase() === (user.email || '').toLowerCase());
  if (!currentMember) { await supabase.auth.signOut(); throw new Error('This account is not on the THE ARCHIVE member list.'); }
  members = memberRows || [];
  membersById = new Map(members.filter((m) => m.user_id).map((m) => [m.user_id, m.display_name]));
  membersById.set(user.id, currentMember.display_name || user.email || 'MEMBER');
  ui.accountLine.textContent = `SIGNED IN · ${currentMember.display_name || user.email}`;
  ui.accountLineTop.textContent = currentMember.display_name || user.email;
  loadAppearance();
  ui.authPanel.classList.add('hidden');
  ui.workspace.classList.remove('hidden');
  await loadLibrary();
  await ensureDefaultLifeChangelog();
  await setupLibraryRealtime();
  await connectPresence();
  const ownFolderName = (currentMember?.display_name || currentUser.email?.split('@')[0] || '').trim().toUpperCase();
  const ownFolder = folders.find((folder) => folder.created_by === currentUser.id && folder.name.toUpperCase() === ownFolderName);
  const ownChangelog = documents.find((doc) => doc.owner_id === currentUser.id && doc.title.toLowerCase() === 'my life changelog' && !doc.trashed_at);
  selectedFolderId = ownFolder?.id || ownChangelog?.folder_id || folders[0]?.id || null;
  renderFolders(); renderDocumentList();
  setView('home');
}
async function teardownWorkspace() {
  const states = [...docStates.values()];
  for (const state of states) clearTimeout(state.persistTimer);
  for (const state of states) {
    if (!await flushUpdates(state)) {
      if (active === state) setDraftState('SYNC FAILED · NOT SIGNED OUT', 'error');
      return false;
    }
  }
  clearInterval(presenceHeartbeat);
  for (const state of states) {
    if (state.channel) { try { await supabase.removeChannel(state.channel); } catch {} }
    state.ydoc.destroy();
  }
  docStates.clear();
  if (libraryChannel) { try { await supabase.removeChannel(libraryChannel); } catch {} libraryChannel = null; }
  if (presenceChannel) { try { await supabase.removeChannel(presenceChannel); } catch {} presenceChannel = null; }
  if (wellChannel) { try { await supabase.removeChannel(wellChannel); } catch {} wellChannel = null; }
  currentUser = null; currentMember = null; active = null; activeDocument = null; activeDocumentId = null;
  return true;
}
function showLogin() {
  ui.authPanel.classList.remove('hidden');
  ui.workspace.classList.add('hidden');
  ui.accountLine.textContent = 'NOT CONNECTED';
}
async function initAuth() {
  const { data: { session: existing } } = await supabase.auth.getSession();
  if (existing?.user) {
    try { await enterWorkspace(existing.user); }
    catch (error) { showLogin(); setAuthMessage(error.message || 'Could not sign in.', 'error'); }
  } else showLogin();
  supabase.auth.onAuthStateChange(async (event, nextSession) => {
    session = nextSession;
    if (nextSession?.access_token) supabase.realtime.setAuth(nextSession.access_token).catch(() => {});
    if (event === 'SIGNED_IN' && nextSession?.user && !currentUser) {
      try { await enterWorkspace(nextSession.user); }
      catch (error) { showLogin(); setAuthMessage(error.message || 'Could not sign in.', 'error'); }
    }
    if (event === 'SIGNED_OUT') { await teardownWorkspace(); showLogin(); }
  });
}

function setupEvents() {
  ui.wellForm.addEventListener('submit', sendWellMessage);
  ui.wellInput.addEventListener('keydown', (event) => { if (event.key === 'Enter' && !event.shiftKey) { event.preventDefault(); ui.wellForm.requestSubmit(); } });
  ui.wellCancelReply.addEventListener('click', clearWellReply);
  ui.wellShareBtn.addEventListener('click', shareWellDocument);
  ui.settingsBtn.addEventListener('click', openSettings);
  ui.closeSettingsBtn.addEventListener('click', closeSettings);
  ui.settingsPanel.addEventListener('click', (event) => { if (event.target === ui.settingsPanel) closeSettings(); });
  ui.themeSelect.addEventListener('change', saveAppearance);
  ui.fontSelect.addEventListener('change', saveAppearance);
  ui.fontSizeRange.addEventListener('input', () => { ui.fontSizeValue.textContent = `${ui.fontSizeRange.value}%`; saveAppearance(); });
  document.addEventListener('keydown', (event) => { if (event.key === 'Escape' && !ui.settingsPanel.classList.contains('hidden')) closeSettings(); });
  ui.authForm.addEventListener('submit', async (event) => {
    event.preventDefault(); ui.signInBtn.disabled = true; setAuthMessage('Signing in…');
    const { error } = await supabase.auth.signInWithPassword({ email: ui.email.value.trim(), password: ui.password.value });
    ui.signInBtn.disabled = false; if (error) setAuthMessage(error.message, 'error');
  });
  ui.createAccountBtn.addEventListener('click', async () => {
    const email = ui.email.value.trim(), password = ui.password.value;
    if (!email || password.length < 8) { setAuthMessage('Enter your email and a password of at least 8 characters.', 'error'); return; }
    ui.createAccountBtn.disabled = true; setAuthMessage('Creating account…');
    const { data, error } = await supabase.auth.signUp({ email, password, options: { emailRedirectTo: location.origin } });
    ui.createAccountBtn.disabled = false;
    if (error) setAuthMessage(error.message, 'error');
    else if (data.session) setAuthMessage('Account created. Opening THE ARCHIVE…', 'ok');
    else setAuthMessage('Account created. Confirm your email, then sign in. The email must be on the member list.', 'ok');
  });
  ui.signOutBtn.addEventListener('click', async () => {
    ui.signOutBtn.disabled = true;
    const safeToSignOut = await teardownWorkspace();
    if (safeToSignOut) await supabase.auth.signOut();
    else alert('Sign-out was paused because some edits are not synced. Keep this tab open and retry after the sync indicator returns to SAVED.');
    ui.signOutBtn.disabled = false;
  });
  document.querySelectorAll('.nav-tab').forEach((tab) => tab.addEventListener('click', () => setView(tab.dataset.view)));
  $('openLibraryBtn')?.addEventListener('click', () => setView('library'));
  ui.newFolderBtn.addEventListener('click', createFolder);
  ui.renameFolderBtn.addEventListener('click', renameFolder);
  ui.deleteFolderBtn.addEventListener('click', deleteFolder);
  ui.bulkTrashDocsBtn.addEventListener('click', bulkMoveDocumentsToTrash);
  ui.bulkDeleteFoldersBtn.addEventListener('click', bulkDeleteEmptyFolders);
  ui.bulkClearSelectionBtn.addEventListener('click', clearBulkSelection);
  ui.newDocumentBtn.addEventListener('click', createDocument);
  ui.documentSearch.addEventListener('input', renderDocumentList);
  ui.trashViewBtn.addEventListener('click', () => setView('trash'));
  ui.documentName.addEventListener('change', async () => { if (isOwner && ui.documentName.value.trim()) await updateDocument({ title: ui.documentName.value.trim(), display_name: ui.documentName.value.trim() }); else ui.documentName.value = activeDocument?.title || ''; });
  ui.moveFolderSelect.addEventListener('change', (event) => moveDocument(event.target.value));
  ui.archiveDocumentBtn.addEventListener('click', toggleDocumentArchive);
  ui.trashDocumentBtn.addEventListener('click', moveDocumentToTrash);
  ui.docTitle.addEventListener('input', () => applyEditorInput('title'));
  ui.docBody.addEventListener('input', () => applyEditorInput('body'));
  ui.openReleaseComposerBtn.addEventListener('click', openReleaseComposer);
  ui.closeReleaseComposerBtn.addEventListener('click', () => ui.releaseComposer.classList.add('hidden'));
  ui.addReleaseItemBtn.addEventListener('click', () => renderReleaseItemRow());
  ui.publishReleaseBtn.addEventListener('click', publishRelease);
  ui.toggleHistoryBtn.addEventListener('click', () => { ui.historyPanel.classList.toggle('hidden'); if (!ui.historyPanel.classList.contains('hidden')) loadRevisions(true).catch((e) => alert(e.message)); });
  ui.loadMoreReleasesBtn.addEventListener('click', () => loadRevisions(false).catch((error) => alert('Could not load older releases: ' + error.message)));
  ui.closeHistoryBtn.addEventListener('click', () => ui.historyPanel.classList.add('hidden'));
  ui.deleteAllReleasesBtn.addEventListener('click', deleteAllRevisions);
  ['pointerdown','keydown','touchstart','mousemove'].forEach((eventName) => window.addEventListener(eventName, markActivity, { passive: true }));
  window.addEventListener('beforeunload', () => { for (const state of docStates.values()) if (state.pendingUpdates.length) flushUpdates(state); });
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') { for (const state of docStates.values()) flushUpdates(state); } else { markActivity(); syncRealtimeToken(); } });
  window.addEventListener('online', () => { if (active) flushUpdates(active); });
}

async function boot() {
  if (!SUPABASE_URL || !SUPABASE_KEY) {
    ui.appLoader?.classList.add('hidden'); ui.configError.classList.remove('hidden'); ui.configError.textContent = 'Configuration missing: set the Supabase project URL and publishable key in config.js.'; return;
  }
  supabase = createClient(SUPABASE_URL, SUPABASE_KEY, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, lock: acquireAuthLock }, realtime: { params: { eventsPerSecond: 20 } } });
  setupEvents();
  try { await initAuth(); }
  finally { ui.appLoader?.classList.add('hidden'); }
}
boot().catch((error) => { console.error(error); ui.appLoader?.classList.add('hidden'); ui.configError.classList.remove('hidden'); ui.configError.textContent = `STARTUP ERROR: ${error.message || error}`; });