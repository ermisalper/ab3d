# Video 1: «Von der Idee zum Shirt», Fassung 1

Stand 28.12.2026. 1080 × 1920, 24 Bilder pro Sekunde, 10.25 Sekunden, ohne Ton. Berk hat das Video am 28.12.2026 freigegeben. Veröffentlicht ist nichts.

| Sekunde | Bild | Text |
| --- | --- | --- |
| 0 bis 2.3 | Eingabefeld, die Idee wird getippt | «Deine Idee …» |
| 2.3 bis 7.5 | Probeclip, das Motiv erscheint auf dem Shirt | «… wird dein Shirt.» und «Beispiel: Motiv und Shirt mit KI erstellt» |
| 7.5 bis 10.25 | dunkles Schlussbild | CAPPATEX, «Dein Motiv. Dein Produkt.», «Einzeln für dich gedruckt» |

- Fertige Datei: Medium `09819528-5deb-44cf-870b-d2722ba6440e` im Higgsfield-Konto,
  SHA-256 `19db4d4664d3a4a0bfe082ee858d2e9e5fd5cc632fbb06a7871c23a8b7485d0c`.
- Ausgangsclip: Auftrag `b504d8fa-d67a-4c54-9da6-644407b24cb1`. Der Schnitt kostete keine Credits.
- Es fehlen bewusst: Webadresse, Preis und Startdatum. Die Adresse folgt nach dem Domainentscheid.

## Neu erstellen

`schnittvorlage.html` als `ad.html` ablegen, dazu `anton.woff2` und `inter.woff2` aus `public/fonts/`, den Clip
als `../v.mp4` und einen leeren Ordner `f`. Danach `r.js` und `go.sh` mit diesem Inhalt anlegen und `bash go.sh` starten.

`r.js`:

```js
const {chromium}=require("playwright");(async()=>{const W=+process.argv[2],N=3,b=await chromium.launch(),p=await b.newPage({viewport:{width:1080,height:1920}});await p.goto("file://"+__dirname+"/ad.html");await p.evaluate(()=>Promise.all([document.fonts.load("400 40px Anton"),document.fonts.load("600 40px Inter")]).then(r=>{if(r.some(x=>!x.length))throw Error("font")}));
for(let i=W;i<246;i+=N){await p.evaluate(t=>seek(t),i/24);await p.screenshot({path:`f/${String(i).padStart(4,"0")}.png`,omitBackground:true})}await b.close()})().catch(e=>{console.error(e);process.exit(1)})
```

`go.sh`:

```bash
set -e
export NODE_PATH=$(npm root -g)
node r.js 0 & A=$!; node r.js 1 & B=$!; node r.js 2 & C=$!; wait $A; wait $B; wait $C
ffmpeg -v error -y -f lavfi -i color=c=0xF1EEE8:s=1080x1920:r=24:d=10.25 -i ../v.mp4 -framerate 24 -i f/%04d.png -filter_complex "[1:v]crop=720:994:0:130,scale=1080:1490:flags=lanczos,tpad=stop_mode=clone:stop_duration=3,setpts=PTS-STARTPTS+2.3/TB[c];[0:v][c]overlay=0:430:eof_action=pass[b];[b][2:v]overlay=0:0:shortest=1,format=yuv420p[o]" -map "[o]" -r 24 -frames:v 246 -c:v libx264 -preset medium -crf 17 -movflags +faststart out.mp4
echo done
```
