<div align="center">

<img src="assets/logo.png" alt="UMCS Plan Zajęć" width="200" />

# UMCS Plan Zajęć

**Mobilna aplikacja do przeglądania planu zajęć UMCS na Androidzie i iOS**

Wybierz swój rocznik lub prowadzącego, sprawdź gdzie i kiedy masz zajęcia, dostań powiadomienie zanim zaczną się następne i ekspportuj plan do kalendarza systemowego.

</div>

---

## Co potrafi

- **Plan dnia z banerem „Następnie / Teraz"** — od razu po odpaleniu apki widzisz ile zostało do następnych zajęć
- **Trzy tryby profilu** — student (z wyborem rocznika), prowadzący lub konkretna sala
- **Wybór grup** — w wizualnym selektorze ukrywasz zajęcia z innej grupy
- **Własne kafle** — dodaj swoje zajęcia (siłownia, praca, dyżur) z powtarzalnością co tydzień / co 2 tygodnie / jednorazowo
- **Notatki do zajęć** — przyczep notkę („kolokwium 15.03", „projekt na piątek") do konkretnego przedmiotu, na karcie zajęć pojawi się znacznik 📝
- **Wyszukiwanie wolnych sal** — sprawdź które sale UMCS są wolne w tej chwili, z informacją „wolna do 14:00"
- **Podgląd planu prowadzącego / sali** — z możliwością przypięcia ulubionych do szybkiego dostępu
- **Powiadomienia push** — przypomnienie 5/10/15/30 min przed każdymi zajęciami (lokalne, bez backendu)
- **Eksport do kalendarza** — plan na 8 tygodni do przodu zapisany jako dedykowany kalendarz w telefonie (Google Calendar / iOS Calendar)
- **Motyw jasny / ciemny / systemowy** — z dynamicznym dostosowaniem koloru paska systemu
- **Nawigacja gestami** — przesuń palcem w lewo / prawo żeby zmienić dzień

## Stack technologiczny

- **[Expo SDK 54](https://expo.dev/)** + **[Expo Router](https://docs.expo.dev/router/introduction/)** (file-based routing)
- **React Native 0.81** z nową architekturą (Fabric + TurboModules)
- **TypeScript**
- **[Zustand](https://github.com/pmndrs/zustand)** + AsyncStorage — globalny stan persystowany lokalnie
- **[TanStack Query v5](https://tanstack.com/query)** — cache i synchronizacja danych z API
- **HTML scraping** strony moria.umcs.lublin.pl — endpointy publiczne, bez wymagań VPN
- **[expo-notifications](https://docs.expo.dev/versions/latest/sdk/notifications/)** — lokalne powiadomienia push
- **[expo-calendar](https://docs.expo.dev/versions/latest/sdk/calendar/)** — eksport do kalendarza systemowego
- **react-native-reanimated 4** + **react-native-worklets** — animacje + worklety na UI thread

## Uruchomienie lokalne

Wymagania: Node.js 20+, [Expo Go](https://expo.dev/go) na telefonie.

```bash
git clone <repo-url>
cd mobilny_plan
npm install --legacy-peer-deps
npx expo start --clear
```

Zeskanuj kod QR aplikacją Expo Go (Android) albo aparatem (iOS).

> ⚠️ **Ważne:** zawsze instaluj paczki z flagą `--legacy-peer-deps`. Projekt ma konflikt peer-deps między `react@19.1.0` a `react-dom@19.2.5` (wymaganym przez expo-router). Plik `.npmrc` w repo wymusza to też dla EAS Build.

## Build APK (EAS)

```bash
npx eas-cli login
npx eas-cli build -p android --profile preview
```

Build leci na chmurze Expo (~10-20 min), kończy się linkiem do APK i kodem QR. Profile zdefiniowane w [`eas.json`](eas.json):

- **preview** — APK do bezpośredniej instalacji (do testów)
- **production** — AAB do Google Play
- **development** — Dev Client (jeśli będziesz dodawać natywny kod)

## Struktura projektu

```
app/                       Routes (Expo Router)
  (tabs)/                  Tab bar: Plan / Szukaj / Ustawienia
    index.tsx              Główny ekran planu (banner + dzień + modal)
    search.tsx             Wyszukiwarka prowadzących, sal, wolnych sal
    settings.tsx           Motyw, powiadomienia, eksport, profil
  onboarding/              Pierwsze uruchomienie — wybór profilu
  group-picker/            Selektor grup (po wyborze rocznika)
  custom-event/
    new.tsx                Formularz tworzenia / edycji własnego kafla
    list.tsx               Lista zapisanych własnych kafli
  plan-preview.tsx         Podgląd planu prowadzącego / sali
  _layout.tsx              Root stack + theme provider + StatusBar

src/
  api/                     Klient HTTP + scraper HTML
  components/
    schedule/              ActivityCard, DayColumn, NextClassBanner
    ui/colors.ts           Paleta motywu (light + dark) i hook useThemeColors
  hooks/
    useSchedule.ts         Plan użytkownika (cache 30 min)
    useExternalSchedule.ts Plan dowolnego prowadzącego / sali
    useFreeRooms.ts        Wyszukiwanie wolnych sal (8 workerów równolegle)
    useNotificationsScheduler.ts   Lokalne powiadomienia o zajęciach
    useCalendarExport.ts   Eksport do kalendarza systemowego
  store/                   Zustand stores (persist + AsyncStorage)
    userStore.ts           Profil użytkownika i flagi onboardingu
    themeStore.ts          Wybrany motyw
    notificationsStore.ts  Włączone? + ile minut przed
    customEventsStore.ts   Własne kafle
    eventVisibilityStore.ts  Ukryte zajęcia (selektor grup)
    notesStore.ts          Notatki użytkownika per zajęcia
    pinnedStore.ts         Przypięte plany prowadzących / sal
  utils/                   Helpery dat, parzystości tygodnia, scheduleBuilder
  types/                   Definicje typów
```

## Skąd biorą się dane

Aplikacja używa **scrapingu HTML** stron publicznych UMCS-u (`https://moria.umcs.lublin.pl/students/{id}` etc.), a nie oficjalnego JSON API. Powód:

- **JSON API UMCS** (endpointy `/activity_list_for_*`, `/teacher`, `/room`, `/students`) działa **tylko w sieci UMCS / VPN** — apka byłaby bezużyteczna poza kampusem
- **Strony HTML** są publicznie dostępne — działają z każdej sieci

Konsekwencja: API nie zwraca informacji o parzystości tygodnia (`week`), więc wszystkie zajęcia z planu są traktowane jako co-tygodniowe. Tylko własne kafle obsługują parzystość.

## Licencja

Nie ustalono — jeśli planujesz fork / wykorzystanie, zapytaj autora.

---

<div align="center">
Made with React Native + Expo
</div>
