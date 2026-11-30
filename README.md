# Trygonometria: interaktywny kurs (strona)

Statyczna strona (HTML + CSS + JavaScript bez budowania). KaTeX jest dołączony lokalnie (`vendor/katex`), więc strona działa offline.

## Uruchomienie
- Najprościej: otwórz `index.html` w przeglądarce (działa także z `file://`).
- Albo lokalny serwer: `python3 -m http.server 8000` w tym folderze, potem http://localhost:8000.

## Struktura
| Ścieżka | Zawartość |
|---|---|
| `index.html` | treść 8 rozdziałów, powtórka, źródła CKE |
| `css/style.css` | styl (ciemny motyw, kolory zgodne z animacjami) |
| `js/core.js` | narzędzia: KaTeX, canvas, suwaki, formatowanie liczb |
| `js/widgets1.js`, `widgets2.js`, `widgets3.js` | interaktywne ćwiczenia (trójkąt, okrąg, wykresy, redukcja, suma kątów, równania, kalkulator trójkąta) |
| `js/data.js` | quizy, zadania, fiszki, ściągawka (każdy element ma funkcję `chk()` do audytu) |
| `js/quiz.js`, `js/main.js` | silnik quizów/zadań, nawigacja, filtr poziomu, wideo |
| `video/`, `img/` | 8 filmów Manim (H.264, 1080p/30, ok. 1–2 MB każdy) i plakaty |
| `tests/audit.js` | audyt matematyczny (`node tests/audit.js`) |
| `tests/browser/*.js` | testy w przeglądarce (Playwright, patrz niżej) |

## Dodawanie/zmiana treści
- Nowe pytanie lub zadanie: dopisz do `js/data.js` wraz z `chk()` i uruchom `node tests/audit.js`.
- Plakietki poziomu: klasy `lvl lvl-p` (PODSTAWA), `lvl lvl-r` (ROZSZERZENIE), `lvl lvl-x` (UZUPEŁNIENIE). Atrybut `data-level="p|r|x|mix"` na elemencie steruje filtrem u góry strony.

## Testy
- `node tests/audit.js`: ponad 1300 sprawdzeń numerycznych (quizy, zadania, tabele, wzory redukcyjne, rozwiązania równań i nierówności, kalkulator trójkąta).
- Testy przeglądarkowe (wymagają `npm i playwright-core` oraz Chrome/Edge; ścieżkę przeglądarki ustaw w `EDGE`): uruchom serwer na porcie 8765 i `node tests/browser/functional.js`.
