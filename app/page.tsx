'use client';

import { useEffect, useMemo, useState } from 'react';

type User = {
  userId: string;
  email: string;
};

type Material = {
  id: string;
  title: string;
  fileName: string;
  fileType: string;
  createdAt: string;
};

type GuestMaterial = Material & { content: string };

type Goal = {
  id: string;
  content: string;
  tags: string[];
  source: string;
};

type LessonPlan = {
  id: string;
  title: string;
  subject: string;
  durationMinutes: number;
  createdAt: string;
  theme: string;
};

const guestStorageKey = 'lesvoorbereiding-guest';

const defaultGuestState = {
  goals: [] as Goal[],
  materials: [] as GuestMaterial[],
  lessonPlans: [] as Array<LessonPlan & { content: string; versions: string[] }>
};

export default function HomePage() {
  const [user, setUser] = useState<User | null>(null);
  const [isGuest, setIsGuest] = useState(false);
  const [authForm, setAuthForm] = useState({ email: '', password: '' });
  const [materials, setMaterials] = useState<Material[]>([]);
  const [goals, setGoals] = useState<Goal[]>([]);
  const [lessonPlans, setLessonPlans] = useState<LessonPlan[]>([]);
  const [guestState, setGuestState] = useState(defaultGuestState);
  const [message, setMessage] = useState<string>('');

  const [materialForm, setMaterialForm] = useState({ title: '', tags: '' });
  const [goalForm, setGoalForm] = useState({ content: '', tags: '', source: 'handmatig' });
  const [lessonForm, setLessonForm] = useState({
    subject: 'PAV Mavo',
    grade: '2',
    classGroup: '2A',
    theme: '',
    durationMinutes: 50,
    schoolForm: 'mix'
  });
  const [generated, setGenerated] = useState('');
  const [selectedLesson, setSelectedLesson] = useState<LessonPlan | null>(null);
  const [selectedContent, setSelectedContent] = useState('');
  const [search, setSearch] = useState('');

  useEffect(() => {
    fetch('/api/auth/me')
      .then((res) => res.json())
      .then((data) => {
        if (data.user) {
          setUser(data.user);
          setIsGuest(false);
        }
      })
      .catch(() => {
        setUser(null);
      });

    const stored = localStorage.getItem(guestStorageKey);
    if (stored) {
      setGuestState(JSON.parse(stored));
    }
  }, []);

  useEffect(() => {
    if (isGuest) {
      localStorage.setItem(guestStorageKey, JSON.stringify(guestState));
    }
  }, [guestState, isGuest]);

  useEffect(() => {
    if (user) {
      loadMaterials();
      loadGoals();
      loadLessonPlans();
    }
  }, [user]);

  const loadMaterials = async () => {
    const response = await fetch('/api/materials');
    if (response.ok) {
      const data = await response.json();
      setMaterials(data.materials);
    }
  };

  const loadGoals = async () => {
    const response = await fetch('/api/goals');
    if (response.ok) {
      const data = await response.json();
      setGoals(data.goals);
    }
  };

  const loadLessonPlans = async () => {
    const response = await fetch(`/api/lesson-plans/list?search=${encodeURIComponent(search)}`);
    if (response.ok) {
      const data = await response.json();
      setLessonPlans(data.lessonPlans);
    }
  };

  const guestGoals = guestState.goals.map((goal) => goal.content);
  const guestMaterials = guestState.materials.map((material) => material.content || material.title);

  const handleRegister = async () => {
    setMessage('');
    const response = await fetch('/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(authForm)
    });
    const data = await response.json();
    if (response.ok) {
      setUser({ userId: data.id, email: data.email });
      setIsGuest(false);
    } else {
      setMessage(data.error ?? 'Registratie mislukt.');
    }
  };

  const handleLogin = async () => {
    setMessage('');
    const response = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(authForm)
    });
    const data = await response.json();
    if (response.ok) {
      setUser({ userId: data.id, email: data.email });
      setIsGuest(false);
    } else {
      setMessage(data.error ?? 'Inloggen mislukt.');
    }
  };

  const handleGuest = () => {
    setUser(null);
    setIsGuest(true);
  };

  const handleLogout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' });
    setUser(null);
    setIsGuest(false);
  };

  const handleMaterialUpload = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    formData.append('title', materialForm.title);
    formData.append('tags', materialForm.tags);

    if (isGuest) {
      const file = formData.get('file');
      if (!file || !(file instanceof File)) {
        setMessage('Selecteer een bestand.');
        return;
      }
      if (!file.type.includes('text') && !file.name.endsWith('.txt')) {
        setMessage('Gastmodus ondersteunt enkel TXT-bestanden.');
        return;
      }
      const content = await file.text();
      setGuestState((prev) => ({
        ...prev,
        materials: [
          {
            id: String(Date.now()),
            title: materialForm.title || file.name,
            fileName: file.name,
            fileType: file.type || 'text/plain',
            createdAt: new Date().toISOString(),
            content
          },
          ...prev.materials
        ]
      }));
      setMaterialForm({ title: '', tags: '' });
      return;
    }

    const response = await fetch('/api/materials', {
      method: 'POST',
      body: formData
    });
    const data = await response.json();
    if (!response.ok) {
      setMessage(data.error ?? 'Upload mislukt.');
      return;
    }
    setMaterialForm({ title: '', tags: '' });
    await loadMaterials();
  };

  const handleGoalSubmit = async () => {
    if (!goalForm.content) {
      setMessage('Vul een doel in.');
      return;
    }
    if (isGuest) {
      setGuestState((prev) => ({
        ...prev,
        goals: [
          ...prev.goals,
          {
            id: String(Date.now()),
            content: goalForm.content,
            tags: goalForm.tags.split(',').map((tag) => tag.trim()).filter(Boolean),
            source: goalForm.source
          }
        ]
      }));
      setGoalForm({ content: '', tags: '', source: 'handmatig' });
      return;
    }
    const response = await fetch('/api/goals', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        content: goalForm.content,
        tags: goalForm.tags.split(',').map((tag) => tag.trim()).filter(Boolean),
        source: goalForm.source
      })
    });
    const data = await response.json();
    if (!response.ok) {
      setMessage(data.error ?? 'Doel opslaan mislukt.');
      return;
    }
    setGoalForm({ content: '', tags: '', source: 'handmatig' });
    await loadGoals();
  };

  const handleGoalUpload = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    formData.append('tags', goalForm.tags);

    if (isGuest) {
      const file = formData.get('file');
      if (!file || !(file instanceof File)) {
        setMessage('Selecteer een bestand.');
        return;
      }
      if (!file.type.includes('text') && !file.name.endsWith('.txt')) {
        setMessage('Gastmodus ondersteunt enkel TXT-bestanden.');
        return;
      }
      const text = await file.text();
      const lines = text
        .split(/\r?\n/)
        .map((line) => line.trim())
        .filter(Boolean);
      setGuestState((prev) => ({
        ...prev,
        goals: [
          ...lines.map((line) => ({
            id: `${Date.now()}-${line}`,
            content: line,
            tags: goalForm.tags.split(',').map((tag) => tag.trim()).filter(Boolean),
            source: file.name
          })),
          ...prev.goals
        ]
      }));
      return;
    }

    const response = await fetch('/api/goals/upload', {
      method: 'POST',
      body: formData
    });
    const data = await response.json();
    if (!response.ok) {
      setMessage(data.error ?? 'Uploaden mislukt.');
      return;
    }
    await loadGoals();
  };

  const handleGenerate = async () => {
    setMessage('');
    setGenerated('Bezig met genereren...');
    const response = await fetch('/api/lesson-plans/generate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...lessonForm,
        guestGoals: isGuest ? guestGoals : undefined,
        guestMaterials: isGuest ? guestMaterials : undefined
      })
    });
    const data = await response.json();
    if (!response.ok) {
      setGenerated('');
      setMessage(data.error ?? 'Genereren mislukt.');
      return;
    }
    setGenerated(data.content ?? '');
  };

  const handleSaveLessonPlan = async () => {
    if (!generated) {
      setMessage('Geen lesvoorbereiding om op te slaan.');
      return;
    }
    if (isGuest) {
      const guestPlan = {
        id: String(Date.now()),
        title: lessonForm.theme || 'Lesvoorbereiding',
        subject: lessonForm.subject,
        durationMinutes: Number(lessonForm.durationMinutes),
        createdAt: new Date().toISOString(),
        theme: lessonForm.theme,
        content: generated,
        versions: [generated]
      };
      setGuestState((prev) => ({
        ...prev,
        lessonPlans: [guestPlan, ...prev.lessonPlans]
      }));
      setMessage('Opgeslagen in gastmodus.');
      return;
    }
    const response = await fetch('/api/lesson-plans/save', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        title: lessonForm.theme || 'Lesvoorbereiding',
        subject: lessonForm.subject,
        grade: lessonForm.grade,
        classGroup: lessonForm.classGroup,
        theme: lessonForm.theme,
        durationMinutes: Number(lessonForm.durationMinutes),
        schoolForm: lessonForm.schoolForm,
        content: generated
      })
    });
    const data = await response.json();
    if (!response.ok) {
      setMessage(data.error ?? 'Opslaan mislukt.');
      return;
    }
    setMessage('Lesvoorbereiding opgeslagen.');
    await loadLessonPlans();
    setSelectedLesson(data.lessonPlan);
  };

  const handleVariation = async (instruction: string) => {
    if (!generated) return;
    setGenerated('Bezig met aanpassen...');
    const response = await fetch('/api/lesson-plans/modify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        lessonPlanId: selectedLesson?.id,
        content: generated,
        instruction
      })
    });
    const data = await response.json();
    if (!response.ok) {
      setGenerated('');
      setMessage(data.error ?? 'Aanpassen mislukt.');
      return;
    }
    setGenerated(data.content ?? '');
  };

  const handleCopy = async () => {
    if (!generated) return;
    await navigator.clipboard.writeText(generated);
    setMessage('Lesvoorbereiding gekopieerd.');
  };

  const handleSearch = async () => {
    if (user) {
      await loadLessonPlans();
    }
  };

  const openLessonPlan = async (plan: LessonPlan) => {
    setSelectedLesson(plan);
    if (isGuest) {
      const guestPlan = guestState.lessonPlans.find((item) => item.id === plan.id);
      if (guestPlan) {
        setSelectedContent(guestPlan.content);
        return guestPlan.content;
      }
      return;
    }

    const response = await fetch(`/api/lesson-plans?id=${plan.id}`);
    if (response.ok) {
      const data = await response.json();
      const latest = data.lessonPlan?.versions?.[0]?.content ?? '';
      setSelectedContent(latest);
      return latest;
    }
  };

  const editLessonPlan = async (plan: LessonPlan) => {
    const content = await openLessonPlan(plan);
    if (content) {
      setGenerated(content);
    }
  };

  const handleGuestDuplicate = (plan: LessonPlan) => {
    if (!isGuest) return;
    const existing = guestState.lessonPlans.find((item) => item.id === plan.id);
    if (!existing) return;
    const duplicated = {
      ...existing,
      id: `${Date.now()}`,
      title: `${existing.title} (kopie)`,
      createdAt: new Date().toISOString()
    };
    setGuestState((prev) => ({
      ...prev,
      lessonPlans: [duplicated, ...prev.lessonPlans]
    }));
  };

  const handleGuestDelete = (plan: LessonPlan) => {
    if (!isGuest) return;
    setGuestState((prev) => ({
      ...prev,
      lessonPlans: prev.lessonPlans.filter((item) => item.id !== plan.id)
    }));
  };

  const displayedGoals = isGuest ? guestState.goals : goals;
  const displayedMaterials = isGuest ? guestState.materials : materials;
  const displayedLessonPlans = isGuest ? guestState.lessonPlans : lessonPlans;

  const filteredLessonPlans = useMemo(() => {
    if (!isGuest || !search) {
      return displayedLessonPlans;
    }
    const term = search.toLowerCase();
    return displayedLessonPlans.filter(
      (plan) =>
        plan.title.toLowerCase().includes(term) ||
        plan.theme.toLowerCase().includes(term)
    );
  }, [displayedLessonPlans, isGuest, search]);

  const sortedLessonPlans = useMemo(() => {
    return [...filteredLessonPlans].sort((a, b) =>
      new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  }, [filteredLessonPlans]);

  return (
    <div className="grid-2">
      <section className="card">
        <h2>Account</h2>
        {user ? (
          <div>
            <p>Ingelogd als <strong>{user.email}</strong></p>
            <div className="actions">
              <button className="secondary" onClick={handleLogout}>Uitloggen</button>
            </div>
          </div>
        ) : (
          <div>
            <label htmlFor="email">E-mail</label>
            <input
              id="email"
              type="email"
              value={authForm.email}
              onChange={(event) => setAuthForm({ ...authForm, email: event.target.value })}
            />
            <label htmlFor="password">Wachtwoord</label>
            <input
              id="password"
              type="password"
              value={authForm.password}
              onChange={(event) => setAuthForm({ ...authForm, password: event.target.value })}
            />
            <div className="actions">
              <button onClick={handleLogin}>Inloggen</button>
              <button className="secondary" onClick={handleRegister}>Registreren</button>
              <button className="ghost" onClick={handleGuest}>Ga verder als gast</button>
            </div>
            {isGuest && (
              <p className="notice">Gastmodus: je data blijft alleen in deze browser en kan verloren gaan.</p>
            )}
          </div>
        )}
        {message && <p>{message}</p>}
      </section>

      <section className="card">
        <h2>Doelenbibliotheek</h2>
        <label htmlFor="goal">Doel plakken</label>
        <textarea
          id="goal"
          value={goalForm.content}
          onChange={(event) => setGoalForm({ ...goalForm, content: event.target.value })}
        />
        <label htmlFor="goal-tags">Tags (vak, graad, schoolvorm)</label>
        <input
          id="goal-tags"
          value={goalForm.tags}
          onChange={(event) => setGoalForm({ ...goalForm, tags: event.target.value })}
          placeholder="PAV, 2, Mavo"
        />
        <div className="actions">
          <button onClick={handleGoalSubmit}>Doel toevoegen</button>
        </div>
        <form onSubmit={handleGoalUpload}>
          <label htmlFor="goal-file">Doelen uploaden (PDF, DOCX, TXT)</label>
          <input id="goal-file" name="file" type="file" accept=".pdf,.docx,.txt" />
          <div className="actions">
            <button type="submit" className="secondary">Upload doelen</button>
          </div>
        </form>
        <div className="table">
          {displayedGoals.map((goal) => (
            <div key={goal.id} className="table-row">
              <div>{goal.content}</div>
              <div>{goal.tags?.join(', ')}</div>
              <div>{goal.source}</div>
              <div className="badge">Doel</div>
              <div />
            </div>
          ))}
        </div>
      </section>

      <section className="card">
        <h2>Lesmateriaal uploaden</h2>
        <form onSubmit={handleMaterialUpload}>
          <label htmlFor="title">Titel</label>
          <input
            id="title"
            value={materialForm.title}
            onChange={(event) => setMaterialForm({ ...materialForm, title: event.target.value })}
            placeholder="Hoofdstuk 3 PAV"
          />
          <label htmlFor="tags">Tags</label>
          <input
            id="tags"
            value={materialForm.tags}
            onChange={(event) => setMaterialForm({ ...materialForm, tags: event.target.value })}
          />
          <label htmlFor="file">Bestand (PDF, DOCX, TXT)</label>
          <input id="file" name="file" type="file" accept=".pdf,.docx,.txt" />
          <div className="actions">
            <button type="submit">Uploaden</button>
          </div>
        </form>
        <div className="table">
          {displayedMaterials.map((material) => (
            <div key={material.id} className="table-row">
              <div>{material.title}</div>
              <div>{material.fileName}</div>
              <div>{material.fileType}</div>
              <div className="badge">Materiaal</div>
              <div />
            </div>
          ))}
        </div>
      </section>

      <section className="card">
        <h2>Lesvoorbereiding genereren</h2>
        <div className="grid-2">
          <div>
            <label>Vak</label>
            <select
              value={lessonForm.subject}
              onChange={(event) => setLessonForm({ ...lessonForm, subject: event.target.value })}
            >
              <option value="PAV Mavo">PAV Mavo</option>
              <option value="PAV Nederlands">PAV Nederlands</option>
              <option value="Ander">Ander</option>
            </select>
          </div>
          <div>
            <label>Graad</label>
            <input
              value={lessonForm.grade}
              onChange={(event) => setLessonForm({ ...lessonForm, grade: event.target.value })}
            />
          </div>
          <div>
            <label>Klasgroep</label>
            <input
              value={lessonForm.classGroup}
              onChange={(event) => setLessonForm({ ...lessonForm, classGroup: event.target.value })}
            />
          </div>
          <div>
            <label>Thema of lesonderwerp</label>
            <input
              value={lessonForm.theme}
              onChange={(event) => setLessonForm({ ...lessonForm, theme: event.target.value })}
            />
          </div>
          <div>
            <label>Lesduur in minuten</label>
            <input
              type="number"
              value={lessonForm.durationMinutes}
              onChange={(event) =>
                setLessonForm({ ...lessonForm, durationMinutes: Number(event.target.value) })
              }
            />
          </div>
          <div>
            <label>Schoolvorm</label>
            <select
              value={lessonForm.schoolForm}
              onChange={(event) => setLessonForm({ ...lessonForm, schoolForm: event.target.value })}
            >
              <option value="BSO">BSO</option>
              <option value="TSO">TSO</option>
              <option value="ASO">ASO</option>
              <option value="BuSO">BuSO</option>
              <option value="mix">mix</option>
            </select>
          </div>
        </div>
        <div className="actions">
          <button onClick={handleGenerate}>Genereer lesvoorbereiding</button>
          <button className="secondary" onClick={handleSaveLessonPlan}>Opslaan</button>
          <button className="ghost" onClick={handleCopy}>Kopieer</button>
        </div>
        {generated && <div className="lesson-output">{generated}</div>}
        {generated && (
          <div className="actions">
            <button className="secondary" onClick={() => handleVariation('Maak korter.')}>Maak korter</button>
            <button className="secondary" onClick={() => handleVariation('Maak actiever.')}>Maak actiever</button>
            <button className="secondary" onClick={() => handleVariation('Maak voor BSO.')}>Maak voor BSO</button>
          </div>
        )}
      </section>

      <section className="card">
        <h2>Mijn lesvoorbereidingen</h2>
        <div className="actions">
          <input
            placeholder="Zoek op titel of thema"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
          <button className="secondary" onClick={handleSearch}>Zoeken</button>
        </div>
        <div className="table">
          {sortedLessonPlans.map((plan) => (
            <div key={plan.id} className="table-row">
              <div>{plan.title}</div>
              <div>{plan.subject}</div>
              <div>{new Date(plan.createdAt).toLocaleDateString('nl-NL')}</div>
              <div>{plan.durationMinutes} min</div>
              <div className="actions">
                <button
                  className="secondary"
                  onClick={() => openLessonPlan(plan)}
                >
                  Openen
                </button>
                <button
                  className="ghost"
                  onClick={() => editLessonPlan(plan)}
                >
                  Bewerken
                </button>
                {!isGuest && (
                  <button
                    className="ghost"
                    onClick={async () => {
                      await fetch('/api/lesson-plans', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ id: plan.id, action: 'duplicate' })
                      });
                      await loadLessonPlans();
                    }}
                  >
                    Dupliceren
                  </button>
                )}
                {isGuest && (
                  <button className="ghost" onClick={() => handleGuestDuplicate(plan)}>
                    Dupliceren
                  </button>
                )}
                {!isGuest && (
                  <button
                    className="ghost"
                    onClick={async () => {
                      await fetch('/api/lesson-plans', {
                        method: 'DELETE',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ id: plan.id })
                      });
                      await loadLessonPlans();
                    }}
                  >
                    Verwijderen
                  </button>
                )}
                {isGuest && (
                  <button className="ghost" onClick={() => handleGuestDelete(plan)}>
                    Verwijderen
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
        {selectedLesson && (
          <div>
            <h3>Geselecteerde lesvoorbereiding</h3>
            <p>{selectedLesson.title}</p>
            {selectedContent && <div className="lesson-output">{selectedContent}</div>}
          </div>
        )}
      </section>
    </div>
  );
}
