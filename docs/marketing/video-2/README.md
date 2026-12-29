# Video 2: «Raclette-Vulkan?», Fassung 1

Stand 28.12.2026. 1080 × 1920, 24 Bilder pro Sekunde, 9 Sekunden, mit Ton. Entwurf aus 720p-Clips. Berk hat den Entwurf am 29.12.2026 freigegeben. Veröffentlicht ist nichts, die Endfassung in 1080p ist nicht beauftragt.

| Sekunde | Bild | Text |
| --- | --- | --- |
| 0 bis 1.5 | Käsevulkan, Käse fliegt in die Kamera | «Raclette-Vulkan?» |
| 1.5 bis 3 | Eingabefeld vor Käse, CAPPATEX | «Klar. Tipp's ein.» |
| 3 bis 5 | Käse trifft das Shirt und wird zum Motiv | «Zack. Dein Shirt.» |
| 5 bis 6.5 | drei Shirts im Halbsekundentakt | «Kuh im All?», «Toast mit Gefühl?», «Gipfeli-Ufo?» |
| 6.5 bis 9 | Schlussfrage, Käse läuft herunter | «Was ist deine Idee?», CAPPATEX |

- Fertige Datei: Medium `8594e3da-eb56-491a-a6fc-cb0e6cbaa64d` im Higgsfield-Konto,
  SHA-256 `62d2fdd1b6664b630aad273d981748f0f06826300971b50f81993b9f5b520a44`.
- Kosten: 62 von höchstens 70 freigegebenen Credits (zwei Clips 56, sieben Standbilder 6).
- Geprüft: Bildfolge, Texte und Logo in der sicheren Zone, Lautstärke -16.7 LUFS, Spitze -1.4 dBFS.
- Nicht geprüft: Höreindruck, Vorschau im Werbeanzeigenmanager, Wirkung bei echten Zuschauenden.

| Material | Auftrag |
| --- | --- |
| Vulkan, nachbearbeitet | `08081794-7bde-46cb-aa52-754aa868460a` |
| Person, leeres Shirt | `1ab483fc-c617-486f-b30d-9db6ea9b19a0` |
| Person, mit Motiv | `b0e0a2cd-c12f-4d4f-b9b2-2aed06973221` |
| Kuh, Toast, Gipfeli | `20943ca5-c18d-4b93-a489-8b62e789f8d5`, `d0b2042a-e876-4578-bb7a-9ebae871f523`, `2a38d0d0-78fe-41b9-a34d-ac6e64ad20bd` |
| Clip Ausbruch | `72efa91c-ca33-43b1-bdec-4bf143398951` |
| Clip Treffer | `c7aeb8c7-9dd5-4c7d-a7b0-3b195efdd545` |

Musik und Schnittgeräusche erzeugt `ton.py` selbst, ohne fremde Aufnahmen. Die Käsegeräusche stammen aus den Clips.

## Neu erstellen

1. `anzeige.html`, `ton.py`, `anton.woff2` und `inter.woff2` (aus `public/fonts/`) in einen Ordner legen. Clips als `c1.mp4` und `c2.mp4`
   in 1080 Pixel Breite als Einzelbilder nach `a/%03d.jpg` und `b/%03d.jpg` schreiben, die Shirts als `cow.jpg`, `toast.jpg`, `ufo.jpg` dazulegen.
2. Im Browser für `n` von 0 bis 215 `await seek(n)` aufrufen und je ein Bild als `f/%04d.jpg` speichern.
3. `python3 ton.py takt.wav` und danach:

```bash
ffmpeg -framerate 24 -i f/%04d.jpg -i takt.wav -i c1.mp4 -i c2.mp4 -filter_complex "[0:v]scale=out_color_matrix=bt709:out_range=tv,format=yuv420p[v];[2:a]asplit[p][q];[p]atrim=0.167:1.167,asetpts=PTS-STARTPTS,afade=t=out:st=0.96:d=0.04,volume=2.2[a1];[q]atrim=2.75:4.04,asetpts=PTS-STARTPTS,afade=t=out:st=0.9:d=0.35,volume=2.2,adelay=1000:all=1[a2];[3:a]atrim=1.5:3.5,asetpts=PTS-STARTPTS,afade=t=out:st=1.9:d=0.1,volume=2.4,adelay=3000:all=1[a3];[1:a]aformat=channel_layouts=stereo,volume=0.6[m];[m][a1][a2][a3]amix=inputs=4:normalize=0:duration=first,loudnorm=I=-15:TP=-1.5:LRA=9,aresample=48000,aformat=channel_layouts=stereo[a]" -map "[v]" -map "[a]" -t 9 -c:v libx264 -crf 18 -colorspace bt709 -color_primaries bt709 -color_trc bt709 -color_range tv -c:a aac -b:a 192k -movflags +faststart out.mp4
```
