# UMCS Plan Zajęć — mobilny_plan

Aplikacja mobilna w React Native (Expo) pozwalająca studentom UMCS przeglądać plan zajęć na telefonie. Dane pochodzą z REST API uczelni.

## Uruchamianie

```bash
npm install --legacy-peer-deps   # ZAWSZE z tym flagiem — projekt ma konflikt peer-deps react-dom vs react
npx expo start --clear           # --clear czyści cache Metro (ważne po zmianach w babel.config.js)
npx expo start --android         # bezpośrednio na Android
```

Bundling testowy (bez uruchamiania serwera):
```bash
npx expo export --platform android --output-dir /tmp/test-build
```

## Krytyczne uwagi o zależnościach

### Nigdy nie rób
- `npm install <paczka>` bez `--legacy-peer-deps` — projekt ma konflikt `react@19.1.0` vs `react-dom@19.2.5` wymagany przez `expo-router`
- `npx expo install <paczka>` — kończy się błędem ERESOLVE z tego samego powodu
- Nie dodawaj `react-native-reanimated` do `plugins` w `app.json` — reanimated v3 nie ma `app.plugin.js`

### Historia problemów z reanimated (ważne!)
- Pierwsza próba: reanimated **v4** padł na braku `react-native-worklets` → tymczasowy downgrade do **v3.16.2**
- v3.16.2 ZADZIAŁAŁ w Expo Go, ale **NIE BUDOWAŁ** się przez EAS na RN 0.81 z New Architecture (C++ używał starych nagłówków `ShadowViewMutation::parentShadowView` itp.)
- Finalne rozwiązanie: **reanimated 4.1.7** + osobny pakiet **`react-native-worklets@~0.6.0`**, w babel.config.js plugin to `react-native-worklets/plugin` (nie `react-native-reanimated/plugin`)
- `babel-preset-expo` musiał być zainstalowany ręcznie jako devDependency (nie było go w projekcie)
- Wersje kompatybilne z Expo SDK 54 + EAS: `react-native-reanimated@4.1.7`, `react-native-worklets@0.6.1`, `react-native-gesture-handler@2.28.0`, `@react-native-async-storage/async-storage@2.2.0`

## API UMCS

Base URL: `https://moria.umcs.lublin.pl/api`

**WAŻNE:** Endpointy wymagające `id` (`activity_list_for_*`, `activity`, `room`, `teacher`, `students`) działają **tylko w sieci UMCS**. Endpointy list (`*_list`) są publicznie dostępne. Testuj aplikację na WiFi UMCS lub przez VPN.

Wszystkie odpowiedzi mają format:
```json
{ "status": "ok" | "error", "result": ..., "error": "..." }
```

| Endpoint | Parametry | Zwraca |
|---|---|---|
| `GET /students_list` | brak | `{ count, array: StudentYear[] }` |
| `GET /students` | `id` (int) | `StudentYear` |
| `GET /teacher_list` | brak | `{ count, array: Teacher[] }` |
| `GET /teacher` | `id` (int) | `Teacher` |
| `GET /room_list` | brak | `{ count, array: Room[] }` |
| `GET /room` | `id` (int) | `Room` |
| `GET /activity_list_for_students` | `id` (studentYearId) | `{ count, array: Activity[] }` |
| `GET /activity_list_for_teacher` | `id` (teacherId) | `{ count, array: Activity[] }` |
| `GET /activity_list_for_room` | `id` (roomId) | `{ count, array: Activity[] }` |
| `GET /activity` | `id` | `Activity` |

### Struktura Activity (rzeczywista — z dokumentacji API)

```
Activity:
  id, subject_id, subject
  type: { id, name, shortcut }        ← obiekt, NIE string
  event_array: ActivityEvent[]
  teacher_array: ActivityTeacher[]
  teacher_count: int

ActivityEvent:
  id, weekday (0=nieplan, 1=Pon…5=Pt), ← NIE 0-based!
  start_time "HH:MM", end_time "HH:MM"
  length "HH:MM", break_length "HH:MM"
  room_id, room (string nazwy sali)     ← sala jest w evencie, nie w activity
  students_count, students_array[]      ← roczniki z numerem grupy

ActivityTeacher:
  id, name (gotowy string "tytuł imię nazwisko")

Teacher (z teacher_list):
  id, degree, first_name, last_name, department_id (int)

Room (z room_list):
  id, name, department_id (int), quantity (NIE capacity)
```

API **nie zawiera** informacji o parzystości tygodnia — wszystkie zajęcia z API traktowane są jako odbywające się co tydzień (`week: null`).

## Architektura

### Routing (Expo Router — file-based)

```
app/
  index.tsx              Guard — przekierowuje na onboarding / group-picker / (tabs)
  _layout.tsx            Root: QueryClientProvider + GestureHandlerRootView
  onboarding/index.tsx   Wybór profilu (student/prowadzący)
  group-picker/index.tsx Wizualny selektor zajęć — kliknij kafel żeby ukryć z planu
  custom-event/new.tsx   Formularz nowego własnego kafla
  (tabs)/
    _layout.tsx          Tab bar (4 zakładki)
    index.tsx            Główny plan — widok dzienny z nawigacją tygodnia
    search.tsx           Wyszukiwarka prowadzących i sal
    favorites.tsx        Ulubione plany
    settings.tsx         Ustawienia, zmiana profilu, reset grup
```

### Przepływ nawigacji

```
Pierwsze uruchomienie:
  onboarding → (student) group-picker → (tabs)
  onboarding → (prowadzący) → (tabs) bezpośrednio

Kolejne uruchomienia:
  app/index.tsx sprawdza store → bezpośrednio (tabs)
```

### Stan globalny (Zustand + AsyncStorage persist)

| Store | Plik | Co trzyma |
|---|---|---|
| `useUserStore` | `src/store/userStore.ts` | tryb (student/teacher/room), ID i nazwa profilu, flagi onboarding/groupPicker |
| `useEventVisibilityStore` | `src/store/eventVisibilityStore.ts` | `hiddenEventIds: string[]` — ID kafli ukrytych przez użytkownika |
| `useCustomEventsStore` | `src/store/customEventsStore.ts` | własne kafle `CustomEvent[]` |
| `useFavoritesStore` | `src/store/favoritesStore.ts` | ulubione plany `FavoriteEntry[]` |

`ScrapedEvent.id` = `` `${subject}::${typeName}::${day}::${startTime}::${group}` `` — stabilny klucz generowany przez `htmlScraper.ts`

### Pobieranie danych — HTML scraping (nie JSON API!)

**Uwaga:** Endpointy JSON API wymagające `id` są dostępne TYLKO w sieci UMCS. Aplikacja używa scrapingu stron HTML które są publicznie dostępne.

- `src/api/htmlScraper.ts`: `scrapeStudentPlan(id)`, `scrapeTeacherPlan(id)`, `scrapeRoomPlan(id)`
- Fetches `https://moria.umcs.lublin.pl/students/{id}` (lub teacher/room), parsuje `<div class="activity_block">` ze strony
- Zwraca `ScrapedEvent[]` — każdy blok = jedno zajęcie w tygodniu
- `staleTime`: 30 minut, `gcTime`: 24 godziny
- Query keys: `['activities', 'student', id]`, `['activities', 'teacher', id]`, `['activities', 'room', id]`

### Scalanie planu (`src/utils/scheduleBuilder.ts`)

Główna logika biznesowa (operuje na `ScrapedEvent[]`):
1. `groupEventsBySubject(events)` — grupuje po kluczu `subject::typeName` (pomocnicze)
2. `filterSelectedEvents(events, hiddenEventIds)` — usuwa zajęcia ukryte przez użytkownika (Set lookup po `ev.id`)
3. `buildScheduleForWeek(events, customEvents, hiddenEventIds, weekStart)` — scala HTML + customowe, sortuje
4. `getEntriesForDay(entries, day)` — filtruje na konkretny dzień

### Parzystość tygodnia

Używamy numeru tygodnia ISO (`getISOWeek` z `date-fns`):
- parzyste = `even` = `week === 0` w Activity
- nieparzyste = `odd` = `week === 1` w Activity

### Kolorowanie zajęć (`src/components/ui/colors.ts`)

`getActivityColor(type)` — mapuje typ zajęć na kolor po `includes()` (case-insensitive):
- wykład → `#003B7A` (granat)
- laboratorium → `#7B2D8B` (fiolet)
- ćwiczenia → `#2D6A4F` (zieleń)
- seminarium → `#C05621` (pomarańcz)
- lektorat → `#2B6CB0` (niebieski)

Custom events mają własny kolor wybrany przez użytkownika z palety 8 kolorów.

### Widok planu (`src/components/schedule/`)

- `ActivityCard` — pozycjonowanie absolutne w siatce czasowej
  - `SLOT_HEIGHT = 64px` per godzina
  - `DAY_START_HOUR = 7`, `DAY_END_HOUR = 21`
  - top i height liczone z `timeToMinutes()`
- `DayColumn` — ScrollView ze siatką godzin + nakładka kart
- Widok tygodniowy w `app/(tabs)/index.tsx` — poziomy scroll dni, strzałki ‹ › do zmiany tygodnia

## Typy domenowe

### `ScrapedEvent` (z HTML scrapera — główny typ danych planu)
```ts
{
  id: string;          // "subject::typeName::day::startTime::group" — stabilny klucz
  subject: string;
  typeName: string;
  startTime: string;   // "HH:MM"
  endTime: string;     // "HH:MM"
  day: number;         // 0=Pon … 4=Pt
  group: number;       // numer grupy 1-based; 1 gdy brak podziału
  totalGroups: number; // 1 gdy brak podziału
  teacher?: string;
  room?: string;
}
```

### `ScheduleEntry` (wewnętrzny — używany w UI)
```ts
{ id, source: 'api'|'custom', subject, type, startTime, endTime, day, week, room?, teacher?, color?, note? }
```

### `CustomEvent` (własne kafle)
```ts
{
  id: string,          // generowany przez generateId() = `${Date.now()}-${Math.random().toString(36).slice(2,9)}`
  title, eventType: 'university'|'sport'|'work'|'other',
  color, startTime, endTime,
  recurrence: { type:'once', date } | { type:'weekly', days:number[] } | { type:'biweekly', days:number[], parity:'even'|'odd' },
  location?, note?
}
```

## Funkcjonalności do zaimplementowania (backlog)

- [ ] Powiadomienia push — `expo-notifications` — przypomnienie X minut przed zajęciami
- [ ] Wykrywanie zmian w planie — polling + porównanie z poprzednim fetche'm
- [ ] Widok tygodniowy (7-kolumnowy grid obok siebie)
- [ ] Wyszukiwarka — możliwość oglądania planu znalezionego prowadzącego/sali (teraz tylko lista)
- [ ] Ulubione — dodawanie z widoku wyszukiwarki (teraz ekran pusty)
- [ ] Edycja i usuwanie własnych kafli (teraz tylko tworzenie)
- [ ] Ciemny motyw
- [ ] Lokalizacja EN

## Gotowe funkcjonalności (MVP)

- [x] Onboarding: wybór studenta lub prowadzącego z wyszukiwarką
- [x] Wizualny selektor zajęć: kliknij kafel żeby ukryć z planu (zakładki dni, dimming, ✓/✕)
- [x] Widok dzienny planu z nawigacją po tygodniach
- [x] Modal szczegółów zajęcia (klik w kafel)
- [x] Własne kafle: jednorazowe, co tydzień, co 2 tygodnie (parzyste/nieparzyste)
- [x] Formularze z walidacją
- [x] Persistencja danych (AsyncStorage)
- [x] Cache planu (TanStack Query 30min/24h)
- [x] Zmiana profilu i reset widoczności zajęć z poziomu ustawień
