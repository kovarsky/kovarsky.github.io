# Источники изображений

- `escher-reptiles.webp`: M. C. Escher, *Reptiles*, литография, март 1943.
  [Музей Escher in The Palace](https://www.escherinhetpaleis.nl/en/about-escher/masterpieces/reptiles).
  [Полная репродукция](https://storagezoomaprd.blob.core.windows.net/escher-production-silverstripe-assets-public/Uploads/Masterpiece/327-reptielen.webp).
  © The M.C. Escher Company — Baarn — Holland.
  Использована целая репродукция без изменения содержания.
- `fish/bream-fish.glb`, `fish/bream-fish.blend`: [Bream Fish (Dorade Royale)](https://sketchfab.com/3d-models/bream-fish-dorade-royale-a3d0e1a597794a9bb74739a13cfc8b77)
  by [BlueMesh](https://sketchfab.com/VapTor),
  [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
  Оригинальная модель из предоставленной пользователем папки `~/Downloads/3d_fish`.
  Атрибуция подтверждена `license.txt` из загрузки Sketchfab; копия — `fish/LICENSE.txt`.
  Исходник Blender извлечён из `bream-fish-dorade-royale/source/Dorade Royale.zip`.
  Изменения: расположение деталей восстановлено по Blender-оригиналу после
  смещения исходной привязки мешей при экспорте glTF; центрирование, поворот
  и единый масштаб для демонстрации PCA. Топология и UV сохранены.
  Цветовая текстура и ambient occlusion извлечены
  без изменения пикселей и встроены в `fish/textures.js`. Для показа настроены
  освещение и материал. PCA интерактивов рассчитан по фиксированным 3000 точкам,
  равномерно семплированным по площади поверхности (seed = 42).
  Идея визуального объяснения PCA через рыбу:
  [Lehalle, PCA fish, Wikimedia Commons](https://commons.wikimedia.org/wiki/File:PCA_fish.png),
  CC BY-SA 2.5. Исходный растровый рисунок в презентацию не включён.
- `mouse-forebrain-umap.png`: Ben Simons Lab, Mouse forebrain atlas, Figure 1.
  [Cluster annotation](https://bensimonslab.github.io/mouse-forebrain-atlas/figure1.html#cluster-annotation).
  Тот же файл, что в `lectures/clustering-slides/assets/`.
- Изображения Digits вычисляются из
  [sklearn.datasets.load_digits](https://scikit-learn.org/stable/modules/generated/sklearn.datasets.load_digits.html).
  Остальные графики и проекции строятся по данным из `data.js`, `pca3d-data.js`
  и `projection-data.js`.

Three.js 0.160.1 включена локально; лицензия MIT — `vendor/THREE-LICENSE.txt`.

- `projections/bolshoi-1883.gif`: «Большой театр. 1883 год», Н. А. Найденов.
  [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Большой_театр_1883.gif), public domain.
- `projections/bolshoi-drawing.jpg`: Большой театр 1821–1824 годов,
  О. И. Бове и А. А. Михайлов. [Чертёж Kannelura](https://kannelura.ru/dr/hits_26_02.jpg).
  При просмотре выделяются фрагменты исходного листа; сам файл сохранён целиком.
- `projections/tesseract.gif`: Jason Hise, анимация проекции вращающегося тессеракта.
  [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Tesseract.gif), public domain.

- `nonlinear/pinhole.jpg`, `nonlinear/fisheye-180.jpg`: Joe Miller, *Nonlinear Projections*, CS 563, WPI.
  [Исходный PDF, страница 10](https://web.cs.wpi.edu/~emmanuel/courses/cs563/S10/talks/wk4_p2_joe_nonlinear_projections.pdf).
  Оригинальные JPEG извлечены через `pdfimages`, без оформления слайда и изменения пикселей.
- `nonlinear/tommy.fbx`, `nonlinear/tommy-texture.png`: Tommy Vercetti, GTA: Vice City (2002), © Rockstar Games.
  [Модель и текстура](https://p3dm.ru/files/characters/human/16245-tommy-vercetti-street-outfit.html), архив `tommy-vercetti-street-outfit.rar`.
  Использован файл `Tommy Vercetti (Street)-Mesh.FBX`; TGA-текстура преобразована в PNG без изменения пикселей.
  Положение меша центрировано для просмотра, UV сохранены. Части поверхности подсвечиваются по координатам UV.
  Текстура совпадает с [референсом пользователя](https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcRhISDGLWS7Hhf7mcSBKk8HEJvos2bKAcUtuOUXtvmCHQ&s=10).

- `projections/8-cell.gif`: Jason Hise, анимация тессеракта, Public domain. Сохранена анимированная версия Wikimedia 250 × 250 (192 кадра). [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:8-cell.gif).
- `projections/8-cell-orig.gif`: Jason Hise, оригинальная анимация тессеракта, CC0 1.0. [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:8-cell-orig.gif).

## Панорамы и картографические проекции

- `cartography/cylindrical-panorama.jpg`: [Paul Bourke, sample_s.jpg](https://paulbourke.net/panorama/sphere2pano/sample_s.jpg), иллюстрация по ссылке пользователя; 800 × 400, без изменений.
- `cartography/spherical-panorama.jpeg`: [Artist Waves, панорама «маленькая планета»](https://artistwaves.com/wp-content/uploads/2017/05/263ef-1rh1-8eo_ua7thuhj7akj2a.jpeg), ссылка пользователя; 1200 × 1200, изображение и водяной знак сохранены.
- `cartography/map-projections.jpg`: [Морская библиотека, картографические проекции](http://sea-library.ru/images/stories/main9/morskie_karti.jpg), ссылка пользователя. На слайде показаны три фрагмента исходной иллюстрации посредством CSS; оригинальный файл сохранён целиком.
- `cartography/earth-blue-marble.jpg`: NASA / Goddard Space Flight Center, [Blue Marble](https://svs.gsfc.nasa.gov/30614/); текстура получена из [официальных примеров Three.js](https://threejs.org/examples/textures/planets/earth_atmos_2048.jpg), 2048 × 1024. `earth-texture.js` содержит ту же фотографическую мозаику в data URL для офлайн-доступа из WebGL и Canvas. Сфера и картографические преобразования построены программно.
- Математика сферических проекций: PROJ [eqc](https://proj.org/en/stable/operations/projections/eqc.html), [merc](https://proj.org/en/stable/operations/projections/merc.html), [cea](https://proj.org/en/stable/operations/projections/cea.html), [aeqd](https://proj.org/en/stable/operations/projections/aeqd.html).

## Единый рассказ о нелинейных методах

- `nonlinear-story/isomap-faces.png`: 18 исходных изображений из 698 синтетических
  лиц контролируемого эксперимента Joshua B. Tenenbaum, Vin de Silva,
  John C. Langford, *A Global Geometric Framework for Nonlinear Dimensionality
  Reduction*, Science 290 (2000), 2319–2323,
  [DOI](https://doi.org/10.1126/science.290.5500.2319).
  Использован [архив face_data.mat в maniTools](https://github.com/kcf-jackson/maniTools/tree/master/inst/face_orientation).
  Выбран фиксированный набор исходных кадров по разнообразию параметров позы
  и освещения; изображение не сгенерировано нейросетью. Яркости приведены
  к общей шкале, кадры увеличены для показа. Индексы и параметры — в данных,
  SHA-256 архива — в `nonlinear-story-manifest.json`.
- `nonlinear-story/distances-k{2,8,50}.png`: вычисленные матрицы кратчайших
  расстояний по графу 650 точек Swiss roll. Созданы `build_nonlinear_story_data.py`.
- `nonlinear-story/moscow-metro-geographical.svg`: готовая географическая карта
  всей сети московского метро, Sameboat и Crimson Hades, на основе OpenStreetMap.
  [Источник](https://commons.wikimedia.org/wiki/File:Moscow_metro_lines_geographical.svg),
  [CC BY-SA 2.0](https://creativecommons.org/licenses/by-sa/2.0/).
- `nonlinear-story/moscow-metro-schematic.png`: готовая полная схема метро,
  МЦК и МЦД, ГУП «Московский метрополитен», август 2026.
  [Источник](https://commons.wikimedia.org/wiki/File:Moscow_Metro_map_(august_2026).png),
  [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/).
  Обе карты сохранены целиком без изменений; редакции сети различаются.

- Головоломка t-SNE воспроизводит вычислительную идею
  [Wattenberg, Viégas, Johnson, How to Use t-SNE Effectively (2016)](https://distill.pub/2016/misread-tsne/).
  Использованы собственные вычисления по фиксированным синтетическим данным.


## Нейроны решётки и тор

- Gardner et al., *Toroidal topology of population activity in grid cells*,
  Nature 602, 123–128 (2022), [DOI](https://doi.org/10.1038/s41586-021-04268-7).
  Статья и материалы распространяются по [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
- `grid-cells/gardner-figure1.png`: [оригинальная Figure 1](https://www.nature.com/articles/s41586-021-04268-7/figures/1),
  [PNG](https://media.springernature.com/full/springer-static/image/art%3A10.1038%2Fs41586-021-04268-7/MediaObjects/41586_2021_4268_Fig1_HTML.png), 2131 × 1538.
  Файл сохранён без изменений. CSS показывает фрагменты: панель c —
  x=1182, y=538, 90 × 90 (траектория и места спайков); панель a —
  x=41, y=20, 242 × 242 (первые девять карт, 3 × 3). Изменения: кадрирование и увеличение для показа.
- `grid-cells/gardner-video1.mp4`: оригинальное [Supplementary Video 1](https://media.springernature.com/original/springer-static/esm/art%3A10.1038%2Fs41586-021-04268-7/MediaObjects/41586_2021_4268_MOESM3_ESM.mp4),
  16 секунд, 1024 × 1024, H.264, без аудио. Файл не изменён; полное декодирование проверено ffmpeg.
  3D UMAP-визуализация активности 149 grid cells модуля R2 в открытой арене;
  цвет кодирует первую главную компоненту. Внутренняя размерность тора — 2.
  `gardner-video1-poster.jpg` — кадр на 8-й секунде.

## Isomap и локальное соседство t-SNE

`neighbor-lesson/geodesic-k2.png`, `geodesic-k10.png`, `geodesic-k80.png` —
собственные тепловые карты всех попарных кратчайших расстояний в существующем
графе 800 точек Swiss roll. Общая шкала 0–143,37; серый означает отсутствие пути.
Генератор: `scripts/build_neighbor_lesson_data.py`. Seed данных: 42.
Сходства, кадры оптимизации и карты трёх групп также вычислены этим скриптом
с помощью scikit-learn и сохранены в `neighbor-lesson-data.json` / `.js`.
Внешние изображения для этого блока не добавлялись.
