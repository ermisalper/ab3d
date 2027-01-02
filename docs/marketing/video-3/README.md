# Video 3: «Noch kein Geschenk?», Fassung 1

Stand 30.12.2026. Zwei Fassungen, je 1080 × 1920, 24 Bilder pro Sekunde, 12 Sekunden, mit Ton. Entwürfe aus 720p-Clips, hochgerechnet.
Berk hat die Erzeugung am 30.12.2026 beauftragt. Die fertigen Entwürfe sind noch nicht freigegeben, veröffentlicht ist nichts.

**Nicht als Werbung schalten, solange das Studio Foto und Text nicht zusammen verarbeitet.** Einzelheiten im [Konzept](KONZEPT.md).

| | Weihnachten (`x`) | Geburtstag (`b`) |
| --- | --- | --- |
| Fertige Datei im Higgsfield-Konto | `57ed8de4-da47-4c39-8b51-2cc132f6e43c` | `c1e81908-a6ad-4b93-8f0f-b6bfc28ae9f0` |
| SHA-256 | `c1d4149808fafe067fed1691d942e374384576a7e144e1cf6ce759145fc389fd` | `e31f61826fca60e0ddb0a130b56a3fff80a32d5992ae199615b190b3ccee0a4b` |
| `1` Person am Laptop | `63f8b16e-e4e5-46c8-80bc-b2e9fe0c4879` | `e4116bee-6214-43a9-bd7c-4f725b37c3e0` |
| `2` Familienfoto | `60f60347-46a8-432d-accd-af98e582a2e0` | `a11ae253-c682-4ee2-b8a5-e84237c14599` |
| `3` Motiv | `70174d36-5538-4500-b152-00cf47a0cdee` | `47fc319e-a478-4771-8c52-df7b241bc668` |
| `4` Shirt | `c01da0d9-5203-49f4-9a2b-435c7a1e42d3` | `2be39dce-e50c-4400-bde4-165da4b7851b` |
| `c1` Clip Einfall | `f84920e9-1d78-4187-b42e-48f3009fd258` | `3d74e953-0faf-4fb8-be37-9f12fb3f5fe6` |
| `c2` Clip Familie | `218cce54-c4a8-4af3-9570-58b21e341d82` | `ffc6c679-20fc-4daf-972d-c78fabf49c54` |

- **Kosten:** 124 von höchstens 140 Credits (vier Clips 112, acht Standbilder 12).
- **Geprüft:** Einzelbilder, Schrift und Logo in der sicheren Zone, Lautstärke -14.0 und -14.1 LUFS, Spitze -1.2 und -1.4 dBFS,
  keine schwarzen Bilder. Die Spracherkennung fand im Lachen keine Wörter.
- **Nicht geprüft:** Höreindruck, Vorschau im Werbeanzeigenmanager, Wirkung bei echten Zuschauenden.
- Der Druck auf dem Shirt reicht am Schluss unter die sichere Zone. Die wichtigen Teile liegen darüber.
- Alle Personen sind erfunden und erwachsen. Musik und Bediengeräusche erzeugt `ton.py`, das Lachen stammt aus den Clips.
- Eine Endfassung in 1080p kostet 128 Credits pro Video und ist nicht beauftragt.

## Neu erstellen

1. `anzeige.html`, `ton.py` und die Schriften `anton-latin-400.woff2` und `inter-latin-var.woff2` in einen Ordner legen.
2. Clip 1 und 2 mit `scale=1080:1920:flags=lanczos,unsharp=5:5:0.5` als `xa/%03d.jpg` und `xc/%03d.jpg` ausgeben, Bild 2 und 3 als
   `x2.jpg` und `x3.jpg` in 900 × 1200 (Geburtstag mit `b` statt `x`).
3. `anzeige.html?k=x` öffnen, für `n` von 0 bis 287 `await seek(n)` aufrufen und je ein Bild als `fx/%04d.jpg` speichern.
4. `python3 ton.py x tx.wav` und danach mit `k=x`:

```bash
ffmpeg -framerate 24 -i f$k/%04d.jpg -i t$k.wav -i ${k}c1.mp4 -i ${k}c2.mp4 -filter_complex "[0:v]scale=out_color_matrix=bt709:out_range=tv,format=yuv420p[v];[2:a]atrim=0.96:3.96,asetpts=PTS-STARTPTS,afade=t=out:st=2.7:d=0.3,volume=1.3[a1];[3:a]atrim=0:4,asetpts=PTS-STARTPTS,afade=t=in:d=0.08,afade=t=out:st=3.1:d=0.9,volume=1.2,adelay=7580:all=1[a2];[1:a]aformat=channel_layouts=stereo[m];[m][a1][a2]amix=inputs=3:normalize=0:duration=first,loudnorm=I=-15:TP=-1.5:LRA=9,aresample=48000,aformat=channel_layouts=stereo[a]" -map "[v]" -map "[a]" -t 12 -c:v libx264 -preset slow -crf 16 -colorspace bt709 -color_primaries bt709 -color_trc bt709 -color_range tv -c:a aac -b:a 192k -movflags +faststart out-$k.mp4
```
