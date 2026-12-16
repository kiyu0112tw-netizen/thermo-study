export function mergeStudyData(snapshots) {
  const solved = new Set();
  const mistakes = {};
  for (const snapshot of snapshots) {
    for (const key of snapshot.solved) solved.add(key);
    for (const [key, record] of Object.entries(snapshot.mistakes)) {
      const previous = mistakes[key];
      const latestWrong = !previous || (record.updated ?? 0) > (previous.updated ?? 0)
        ? record : previous;
      const reviewedAt = Math.max(previous?.reviewedAt ?? 0, record.reviewedAt ?? 0);
      mistakes[key] = {
        ...latestWrong,
        count: (previous?.count ?? 0) + (record.count ?? 0),
        reviewedAt,
        mastered: reviewedAt ? reviewedAt >= (latestWrong.updated ?? 0) : latestWrong.mastered
      };
    }
  }
  return {solved: [...solved], mistakes};
}

export async function connectStudySync({url, publishableKey, app, createClient}) {
  const client = createClient(url, publishableKey);
  const form = document.getElementById('syncLogin');
  const signOut = document.getElementById('syncLogout');
  const status = document.getElementById('syncStatus');
  const deviceKey = 'thermo-study-device-v1';
  const ownerKey = 'thermo-study-sync-owner-v1';
  let device;
  try {
    device = localStorage.getItem(deviceKey) || crypto.randomUUID();
    localStorage.setItem(deviceKey, device);
  } catch {
    status.textContent = '瀏覽器無法保存同步設定。 / Browser storage is unavailable.';
    return;
  }

  let owner;
  let running = false;
  let pending = false;
  let lastUploaded;
  function setSession(session) {
    const next = session?.user.id;
    if (next !== owner) {
      owner = next;
      lastUploaded = undefined;
      app.setRemote([]);
    }
    form.hidden = Boolean(owner);
    signOut.hidden = !owner;
    if (owner) sync();
    else status.textContent = '登入以同步進度與錯題。 / Sign in to sync your progress and mistakes.';
  }

  async function sync() {
    if (!owner) return;
    if (running) {
      pending = true;
      return;
    }
    running = true;
    const userId = owner;
    try {
      const previousOwner = localStorage.getItem(ownerKey);
      if (previousOwner && previousOwner !== userId) {
        status.textContent = '此瀏覽器已綁定其他帳號。請使用原帳號或另一個瀏覽器。 / Use the original account or a different browser.';
        return;
      }
      localStorage.setItem(ownerKey, userId);
      const snapshot = app.getLocal();
      const signature = JSON.stringify(snapshot);
      if (signature !== lastUploaded) {
        const {error} = await client.from('thermo_study_devices').upsert({
          user_id: userId, device_id: device, ...snapshot
        }, {onConflict: 'user_id,device_id'});
        if (error) throw error;
        if (userId !== owner) return;
        lastUploaded = signature;
      }
      const {data, error} = await client.from('thermo_study_devices')
        .select('solved,mistakes').eq('user_id', userId).neq('device_id', device);
      if (error) throw error;
      if (userId !== owner) return;
      app.setRemote(data);
      status.textContent = '已同步 / Synced';
    } catch {
      if (userId === owner) status.textContent = '同步暫停，進度已保留在此瀏覽器。 / Sync paused. Your progress is saved in this browser.';
    } finally {
      running = false;
      if (pending) {
        pending = false;
        sync();
      }
    }
  }

  form.addEventListener('submit', async event => {
    event.preventDefault();
    const button = form.querySelector('button');
    button.disabled = true;
    try {
      const {error} = await client.auth.signInWithOtp({
        email: form.elements.email.value.trim(),
        options: {emailRedirectTo: location.origin + location.pathname}
      });
      if (error) throw error;
      status.textContent = '請到信箱開啟登入連結。 / Open the sign-in link in your email.';
    } catch {
      status.textContent = '無法寄出登入信，請稍後重試。 / Could not send the sign-in link. Try again later.';
    } finally {
      button.disabled = false;
    }
  });
  signOut.addEventListener('click', async () => {
    const {error} = await client.auth.signOut({scope:'local'});
    if (error) status.textContent = '登出失敗，請重試。 / Sign-out failed. Try again.';
  });
  client.auth.onAuthStateChange((_event, session) => {
    // Request the Data API after the auth callback has released its lock.
    setTimeout(() => setSession(session), 0);
  });
  app.onChange(sync);
  window.addEventListener('online', sync);
  window.addEventListener('focus', sync);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) sync(); });
  setInterval(() => { if (!document.hidden) sync(); }, 15000);
}
