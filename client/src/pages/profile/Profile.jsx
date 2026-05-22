import React, { useState, useRef } from 'react';
import useAuthStore from '../../store/authStore';
import api from '../../utils/api';
import { Avatar, Button, Badge, StarRating, LevelBadge } from '../../components/ui/UI';
import toast from 'react-hot-toast';
import styles from './Profile.module.css';

const LANGUAGES = ['Indonesian','English','Japanese','Mandarin','Korean','French','German','Arabic','Spanish','Portuguese','Italian','Russian','Dutch','Hindi','Turkish'];

// ── Tag input for hobbies / movies / books ───────────────────────────────────
function TagInput({ label, icon, values = [], onChange, placeholder }) {
  const [input, setInput] = useState('');

  const add = () => {
    const val = input.trim();
    if (!val || values.includes(val)) { setInput(''); return; }
    onChange([...values, val]);
    setInput('');
  };

  const remove = (v) => onChange(values.filter(x => x !== v));

  return (
    <div className={styles.tagInputWrap}>
      <label className={styles.fieldLabel}>{icon} {label}</label>
      <div className={styles.tagList}>
        {values.map(v => (
          <span key={v} className={styles.tag}>
            {v}
            <button type="button" className={styles.tagRemove} onClick={() => remove(v)}>×</button>
          </span>
        ))}
      </div>
      <div className={styles.tagInputRow}>
        <input
          className={styles.field}
          placeholder={placeholder}
          value={input}
          onChange={e => setInput(e.target.value)}
          onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); add(); } }}
        />
        <button type="button" className={styles.tagAddBtn} onClick={add}>Add</button>
      </div>
    </div>
  );
}

// ── Avatar upload ─────────────────────────────────────────────────────────────
function AvatarUpload({ user, onUploaded }) {
  const [uploading, setUploading] = useState(false);
  const inputRef = useRef(null);

  const handleFile = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 3 * 1024 * 1024) return toast.error('Max file size is 3MB');
    if (!file.type.startsWith('image/')) return toast.error('Please select an image file');

    setUploading(true);
    try {
      const formData = new FormData();
      formData.append('avatar', file);
      const { data } = await api.post(`/users/${user._id}/avatar`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      onUploaded(data.user);
      toast.success('Profile photo updated! 📸');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Upload failed');
    }
    setUploading(false);
  };

  return (
    <div className={styles.avatarUploadWrap}>
      <div className={styles.avatarOuter} onClick={() => !uploading && inputRef.current?.click()}>
        <Avatar src={user?.avatar} name={user?.name || ''} size={88} online />
        <div className={styles.avatarOverlay}>
          {uploading
            ? <span className={styles.uploadSpinner} />
            : <span className={styles.cameraIcon}>📷</span>}
        </div>
      </div>
      <p className={styles.avatarHint}>Tap to change photo</p>
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        style={{ display: 'none' }}
        onChange={handleFile}
      />
    </div>
  );
}

// ── Main Profile page ─────────────────────────────────────────────────────────
export default function Profile() {
  const { user, updateUser, logout } = useAuthStore();
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [activeTab, setActiveTab] = useState('info'); // info | interests

  const [form, setForm] = useState({
    name:              user?.name || '',
    bio:               user?.bio || '',
    country:           user?.country || '',
    nativeLanguage:    user?.nativeLanguage || '',
    learningLanguages: user?.learningLanguages || [],
    level:             user?.level || 'beginner',
    hobbies:           user?.hobbies || [],
    favoriteMovies:    user?.favoriteMovies || [],
    favoriteBooks:     user?.favoriteBooks || [],
  });

  const resetForm = () => setForm({
    name:              user?.name || '',
    bio:               user?.bio || '',
    country:           user?.country || '',
    nativeLanguage:    user?.nativeLanguage || '',
    learningLanguages: user?.learningLanguages || [],
    level:             user?.level || 'beginner',
    hobbies:           user?.hobbies || [],
    favoriteMovies:    user?.favoriteMovies || [],
    favoriteBooks:     user?.favoriteBooks || [],
  });

  const handleAvatarUploaded = (updatedUser) => updateUser(updatedUser);

  const save = async () => {
    if (!form.name.trim()) return toast.error('Name is required');
    setSaving(true);
    try {
      const { data } = await api.put(`/users/${user._id}`, form);
      updateUser(data.user);
      setEditing(false);
      toast.success('Profile updated successfully! ✅');
    } catch { toast.error('Failed to save changes'); }
    setSaving(false);
  };

  const cancelEdit = () => { resetForm(); setEditing(false); };

  const toggleLang = (lang) => {
    setForm(f => ({
      ...f,
      learningLanguages: f.learningLanguages.includes(lang)
        ? f.learningLanguages.filter(l => l !== lang)
        : [...f.learningLanguages, lang],
    }));
  };

  const xpLevel = Math.floor((user?.xp || 0) / 500) + 1;
  const xpPct   = (((user?.xp || 0) % 500) / 500) * 100;

  return (
    <div className={styles.page}>

      {/* ── Cover + Avatar ── */}
      <div className={styles.profileCard}>
        <div className={styles.coverBg} />
        <div className={styles.profileBody}>
          <AvatarUpload user={user} onUploaded={handleAvatarUploaded} />
          <h1 className={styles.userName}>{user?.name}</h1>
          {user?.country && <p className={styles.userCountry}>📍 {user.country}</p>}
          {user?.bio && !editing && <p className={styles.userBio}>{user.bio}</p>}
          <div className={styles.statRow}>
            {[
              { val: user?.totalSessions || 0, lbl: 'Sessions' },
              { val: Number(user?.rating || 0).toFixed(1), lbl: 'Rating' },
              { val: user?.xp || 0, lbl: 'XP' },
              { val: `${user?.streak || 0}🔥`, lbl: 'Streak' },
            ].map((s, i, arr) => (
              <React.Fragment key={s.lbl}>
                <div className={styles.stat}>
                  <span className={styles.statVal}>{s.val}</span>
                  <span className={styles.statLbl}>{s.lbl}</span>
                </div>
                {i < arr.length - 1 && <div className={styles.statDivider} />}
              </React.Fragment>
            ))}
          </div>
        </div>
      </div>

      {/* ── XP Bar ── */}
      <div className={styles.section}>
        <div className={styles.xpHeader}>
          <span className={styles.sectionTitle}>Level {xpLevel}</span>
          <span className={styles.xpSub}>⚡ {user?.xp || 0} XP</span>
        </div>
        <div className={styles.xpBar}><div className={styles.xpFill} style={{ width: `${xpPct}%` }} /></div>
        <p className={styles.xpNext}>{500 - ((user?.xp || 0) % 500)} XP to Level {xpLevel + 1}</p>
      </div>

      {/* ── Main section ── */}
      <div className={styles.section}>
        <div className={styles.sectionHeader}>
          <div className={styles.tabRow}>
            <button className={`${styles.tabBtn} ${activeTab === 'info' ? styles.tabActive : ''}`} onClick={() => setActiveTab('info')}>
              👤 Profile
            </button>
            <button className={`${styles.tabBtn} ${activeTab === 'interests' ? styles.tabActive : ''}`} onClick={() => setActiveTab('interests')}>
              🎯 Interests
            </button>
          </div>
          {!editing
            ? <button className={styles.editBtn} onClick={() => setEditing(true)}>✏️ Edit</button>
            : <div style={{ display: 'flex', gap: 8 }}>
                <button className={styles.cancelBtn} onClick={cancelEdit}>Cancel</button>
                <Button variant="gradient" size="sm" loading={saving} onClick={save}>Save</Button>
              </div>
          }
        </div>

        {/* ── VIEW mode ── */}
        {!editing && activeTab === 'info' && (
          <div className={styles.infoView}>
            <div className={styles.infoGrid}>
              <div className={styles.infoItem}>
                <span className={styles.infoLabel}>Email</span>
                <span className={styles.infoValue}>{user?.email}</span>
              </div>
              <div className={styles.infoItem}>
                <span className={styles.infoLabel}>Country</span>
                <span className={styles.infoValue}>{user?.country || '—'}</span>
              </div>
              <div className={styles.infoItem}>
                <span className={styles.infoLabel}>Native Language</span>
                <span className={styles.infoValue}>{user?.nativeLanguage || '—'}</span>
              </div>
              <div className={styles.infoItem}>
                <span className={styles.infoLabel}>Level</span>
                <LevelBadge level={user?.level} />
              </div>
              <div className={styles.infoItem}>
                <span className={styles.infoLabel}>Rating</span>
                <StarRating rating={user?.rating} />
              </div>
            </div>
            {user?.learningLanguages?.length > 0 && (
              <div className={styles.infoItem} style={{ marginTop: 12 }}>
                <span className={styles.infoLabel}>Learning</span>
                <div className={styles.tagDisplay}>
                  {user.learningLanguages.map(l => <Badge key={l} variant="mauve">{l}</Badge>)}
                </div>
              </div>
            )}
          </div>
        )}

        {!editing && activeTab === 'interests' && (
          <div className={styles.infoView}>
            {[
              { key: 'hobbies',        icon: '🎮', label: 'Hobbies' },
              { key: 'favoriteMovies', icon: '🎬', label: 'Favorite Movies' },
              { key: 'favoriteBooks',  icon: '📚', label: 'Favorite Books' },
            ].map(({ key, icon, label }) => (
              <div key={key} className={styles.interestBlock}>
                <span className={styles.infoLabel}>{icon} {label}</span>
                {user?.[key]?.length > 0
                  ? <div className={styles.tagDisplay}>
                      {user[key].map(v => <span key={v} className={styles.interestTag}>{v}</span>)}
                    </div>
                  : <span className={styles.emptyInterest}>Not set yet — tap Edit to add</span>
                }
              </div>
            ))}
          </div>
        )}

        {/* ── EDIT mode ── */}
        {editing && activeTab === 'info' && (
          <div className={styles.editForm}>
            <label className={styles.fieldLabel}>Full Name</label>
            <input className={styles.field} value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} />

            <label className={styles.fieldLabel}>Country</label>
            <input className={styles.field} placeholder="e.g. Indonesia" value={form.country} onChange={e => setForm(f => ({ ...f, country: e.target.value }))} />

            <label className={styles.fieldLabel}>Bio</label>
            <textarea className={styles.field} rows={3} placeholder="Tell others about yourself..." value={form.bio} onChange={e => setForm(f => ({ ...f, bio: e.target.value }))} maxLength={500} />
            <p className={styles.charCount}>{form.bio.length}/500</p>

            <label className={styles.fieldLabel}>Native Language</label>
            <select className={styles.field} value={form.nativeLanguage} onChange={e => setForm(f => ({ ...f, nativeLanguage: e.target.value }))}>
              <option value="">Select your native language</option>
              {LANGUAGES.map(l => <option key={l} value={l}>{l}</option>)}
            </select>

            <label className={styles.fieldLabel}>Level</label>
            <div className={styles.levelRow}>
              {[['beginner','🌱 Beginner'],['intermediate','📚 Intermediate'],['advanced','🏆 Advanced']].map(([v,l]) => (
                <button key={v} type="button"
                  className={`${styles.levelBtn} ${form.level === v ? styles.levelActive : ''}`}
                  onClick={() => setForm(f => ({ ...f, level: v }))}>{l}</button>
              ))}
            </div>

            <label className={styles.fieldLabel}>Languages I'm Learning</label>
            <div className={styles.langGrid}>
              {LANGUAGES.filter(l => l !== form.nativeLanguage).map(l => (
                <button key={l} type="button"
                  className={`${styles.langChip} ${form.learningLanguages.includes(l) ? styles.langChipActive : ''}`}
                  onClick={() => toggleLang(l)}>{l}</button>
              ))}
            </div>
          </div>
        )}

        {editing && activeTab === 'interests' && (
          <div className={styles.editForm}>
            <TagInput
              label="Hobbies"
              icon="🎮"
              values={form.hobbies}
              onChange={v => setForm(f => ({ ...f, hobbies: v }))}
              placeholder="e.g. Photography, Cooking... then press Enter"
            />
            <TagInput
              label="Favorite Movies"
              icon="🎬"
              values={form.favoriteMovies}
              onChange={v => setForm(f => ({ ...f, favoriteMovies: v }))}
              placeholder="e.g. Parasite, The Dark Knight... then press Enter"
            />
            <TagInput
              label="Favorite Books"
              icon="📚"
              values={form.favoriteBooks}
              onChange={v => setForm(f => ({ ...f, favoriteBooks: v }))}
              placeholder="e.g. Atomic Habits, Dune... then press Enter"
            />
          </div>
        )}
      </div>

      {/* ── Danger zone ── */}
      <div className={styles.section}>
        <Button
          variant="ghost" size="lg" onClick={logout}
          style={{ width: '100%', color: 'var(--error)', borderColor: 'var(--error)' }}
        >
          Sign Out
        </Button>
      </div>
    </div>
  );
}
