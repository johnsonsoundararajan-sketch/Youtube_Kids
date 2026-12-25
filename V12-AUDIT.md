# Triple Circuit artwork audit

The previous review 7d2bc6cf-8916-43ac-9a49-88234bcd46b0 had nine Park lines, no registered set and empty props. Its Tamil conversation mentions a phone, a peeler and a tea strainer. The original classifier defaulted to Park. The renderer called the procedural world painter on unresolved sets and used separate prop drawings. The legacy art manifest held eight project SVGs and twenty Twemoji entries. PixiJS, Anime.js and GSAP supply rendering and motion functionality. None installs illustrated sets. Reference material and the facial test archive were outside the scenery loader.

The new registry has 37 runtime assets. Original files for adaptations and candidate metadata are separate from runtime IDs. The [SVG Repo license](https://www.svgrepo.com/page/licensing/) permits commercial use in projects. Do not resell the standalone artwork. Individual pages are linked below. The tea glass also incorporates public/art/glass.svg. The florist uses a project storefront and counter dressed with imported objects. No external character art was used.

## Verification

rig-check/v12/A.mp4 shows a tea stall with John. B.mp4 shows an exterior traffic study with an unoccupied motorbike. C.mp4 shows a florist display. All are silent H.264 at 1280 × 720, 150 frames at 30 fps. Each capture used the application's setup and cinema functions and the shared registry. The test compares asset lookups to planned IDs, probes duration and frame count, and decodes one frame per second for visual review. A lookup alone cannot prove visibility. The clips use controlled scenes, without testing speech, rider poses or story generation. Run node v12-tests.mjs against the built local server to reproduce.

The recovery process checks both local copies and original artwork, then the approved source URL for unchanged direct imports. New categories and modified art need a reviewed compatible source. Missing recognized artwork blocks production. Language detection is rule-based. The kitchen now includes a strainer and a flat blade-style peeler when mentioned. Vehicle interiors, mounted riders and several other locations still lack reviewed sets. Some imported graphics have heavier outlines than the characters.

## Runtime inventory

Test letters indicate renderer use. A dash means unused in these tests. Paths are relative to the project root. See registry.json for hashes, dimensions and anchors.

Asset | Test | Category | Local file | Source | License | Adaptation
---|---|---|---|---|---|---
chai | A | shops | public/library/shops/chai.svg | public/art/chai.svg | Project artwork | 
cafe | — | shops | public/library/shops/cafe.svg | public/art/cafe.svg | Project artwork | 
jar | A | food | public/library/food/jar.svg | public/art/jar.svg | Project artwork | 
cup | — | drinks | public/library/drinks/cup.svg | public/art/cup.svg | Project artwork | 
tower | B | buildings | public/library/buildings/tower.svg | [SVG Repo](https://www.svgrepo.com/svg/246725/cityscape-town) | SVG Repo License | 
signal | B | buildings | public/library/buildings/signal.svg | [SVG Repo](https://www.svgrepo.com/svg/302164/traffic-light) | SVG Repo License | 
lamp | B | buildings | public/library/buildings/lamp.svg | [SVG Repo](https://www.svgrepo.com/svg/273302/streetlight) | SVG Repo License | 
store | B | shops | public/library/shops/store.svg | [SVG Repo](https://www.svgrepo.com/svg/250308/shop-store) | SVG Repo License | 
grocery | B | shops | public/library/shops/grocery.svg | [SVG Repo](https://www.svgrepo.com/svg/224190/store-groceries) | SVG Repo License | 
market | C | shops | public/library/shops/market.svg | [SVG Repo](https://www.svgrepo.com/svg/269908/supermarkets-store) | SVG Repo License | 
bike | B | vehicles | public/library/vehicles/bike.svg | [SVG Repo](https://www.svgrepo.com/svg/275462/motorbike-motorcycle) | SVG Repo License | 
bouquet | C | nature | public/library/nature/bouquet.svg | [SVG Repo](https://www.svgrepo.com/svg/288791/bouquet) | SVG Repo License | 
plant | A, C | nature | public/library/nature/plant.svg | [SVG Repo](https://www.svgrepo.com/svg/228579/plant-pot) | SVG Repo License | 
flowers | C | nature | public/library/nature/flowers.svg | [SVG Repo](https://www.svgrepo.com/svg/155396/flowerpot) | SVG Repo License | 
bunch | C | nature | public/library/nature/bunch.svg | [SVG Repo](https://www.svgrepo.com/svg/244558/flowers-bouquet) | SVG Repo License | 
roses | C | nature | public/library/nature/roses.svg | [SVG Repo](https://www.svgrepo.com/svg/267039/flower-basket) | SVG Repo License | 
basket | C | household | public/library/household/basket.svg | [SVG Repo](https://www.svgrepo.com/svg/4373/basket) | SVG Repo License | 
strainer | — | household | public/library/household/strainer.svg | [SVG Repo](https://www.svgrepo.com/svg/186323/strainer) | SVG Repo License | 
panel | C | household | public/library/household/panel.svg | [SVG Repo](https://www.svgrepo.com/svg/288905/door-close) | SVG Repo License | 
fan | A | household | public/library/household/fan.svg | [SVG Repo](https://www.svgrepo.com/svg/300080/fan) | SVG Repo License | 
laptop | — | electronics | public/library/electronics/laptop.svg | [SVG Repo](https://www.svgrepo.com/svg/267809/laptop) | SVG Repo License | 
phone | — | electronics | public/library/electronics/phone.svg | [SVG Repo](https://www.svgrepo.com/svg/291143/smartphone-mobile-phone) | SVG Repo License | 
computer | — | electronics | public/library/electronics/computer.svg | [SVG Repo](https://www.svgrepo.com/svg/259544/computer-desktop) | SVG Repo License | 
cloud | B | effects | public/library/effects/cloud.svg | [SVG Repo](https://www.svgrepo.com/svg/178069/cloudy-sky) | SVG Repo License | 
biscuit | A | food | public/library/food/biscuit.svg | [SVG Repo](https://www.svgrepo.com/svg/155602/cookie) | SVG Repo License | 
chair | A | furniture | public/library/furniture/chair.svg | [SVG Repo](https://www.svgrepo.com/svg/208017/chair) | SVG Repo License | 
kettle | A | drinks | public/library/drinks/kettle.svg | [SVG Repo](https://www.svgrepo.com/svg/229199/kettle-teapot) | SVG Repo License | 
park | — | backgrounds | public/library/backgrounds/park.svg | [SVG Repo](https://www.svgrepo.com/svg/246264/park) | SVG Repo License | 
road | B | backgrounds | public/library/backgrounds/road.svg | [SVG Repo](https://www.svgrepo.com/svg/224098/road) | SVG Repo License | 
office | — | backgrounds | public/library/backgrounds/office.svg | [SVG Repo](https://www.svgrepo.com/svg/190035/desk-office) | SVG Repo License | 
carFront | B | vehicles | public/library/vehicles/carFront.svg | [SVG Repo](https://www.svgrepo.com/svg/278833/car) | SVG Repo License | Removed backdrop disc
fruit | — | food | public/library/food/fruit.svg | [SVG Repo](https://www.svgrepo.com/svg/190707/apple-fruit) | SVG Repo License | Removed backdrop
tableTop | A | furniture | public/library/furniture/tableTop.svg | [SVG Repo](https://www.svgrepo.com/svg/276722/desk-table) | SVG Repo License | Isolated wooden table and adjusted viewBox
teaGlass | A | drinks | public/library/drinks/teaGlass.svg | [SVG Repo](https://www.svgrepo.com/svg/244727/glass-of-water) | SVG Repo License | Recoloured water to tea and added rim and reflection from project glass
florist | C | shops | public/library/shops/florist.svg | public/art/chai.svg | Project artwork | Shop shell and counter re-dressed for flowers
studio | — | backgrounds | public/library/backgrounds/studio.svg | public/art/chai.svg | Project artwork | Interior floor, brickwork and wainscot
peeler | — | household | public/library/household/peeler.svg | [SVG Repo](https://www.svgrepo.com/svg/186371/peeler-furniture-and-household) | SVG Repo License | Original
