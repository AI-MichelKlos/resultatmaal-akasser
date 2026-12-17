# Resultatmålinger for a-kasser

Selvstændig visning af Jobindsats RM01AK: afgang til job og uddannelse efter 3 og 6 måneder.

Webadresse: https://ai-michelklos.github.io/resultatmaal-akasser/

## Opdatering
Workflowet synkroniserer dagligt data fra AI-MichelKlos/A-kasseindsigt-dashboard, hvor den officielle API-hentning fra Jobindsats kører. Dette repository har egne visningsfiler, men er afhængigt af kilde-repositoryets dataopdatering. Ingen API-nøgle kopieres.

Data og kildestatus hentes fra samme commit. Indhold og perioder valideres før skrivning. En mislykket kildestatus bevares som en advarsel i dashboardet.

## Publicering
GitHub Settings > Pages > Build and deployment:
Source: GitHub Actions. Workflowet publicerer efter hver synkronisering og kodeændring.

## Metode
Alle visninger følger nyledighedsmåneden. Kildedata i series, counts og statusShares er allerede indekseret efter nyledighedsmåned, også i undergrupper. Læg kun 3 eller 6 kalendermåneder til for at vise STARs opgørelsesmåned som dokumentation.

Del 1 samler årsserier og månedstal for op til tre valg. Ved flere valg har hver gruppe sin graf med fælles skala pr. nedslag. Klik på en procentandel for at vælge samme nyledighedsmåned i tabel 1.3 til 1.5 og del 2. Standard er seneste måned med begge nedslag. Tabellerne viser antal nyledige, forskellen fra samme måned året før og forskellen fra den officielle total.

Del 2 viser arbejdsmarkedsstatus og separate opdelinger på køn, alder, herkomst eller region. Del 3 viser to tidsserier for ét mål ad gangen. Manglende tal vises aldrig som nul. CSV indeholder begge datoer og alle perioder for de valgte a-kasser.

Figurer og tabeller nummereres inden for hver del. Bogstaver a, b og c angiver rækkefølgen af de viste valg ved sammenligning.

## Perioder, ændringer og eksport

Tabel 1.6 og 1.7 viser de samme kalendermåneder for hvert år. Året til dato slutter ved den nyeste fælles nyledighedsmåned med begge nedslag. Hver andel vægtes med det tilhørende antal nyledige. Da kilden offentliggør afrundede andele, er de vægtede tal omtrentlige. Hvis en måned mangler, vises en prik for hele perioden.

Figur 3.3 og 3.4 viser forskellen mellem en andel og andelen præcis tolv måneder tidligere, i procentpoint. Figurer kan hentes lokalt som SVG og PNG med kildeangivelse.

## Kontrol af historiske revisioner

Fire daterede udtræk af RM01AK fra kilderepositoriet illustrerer ændringer for I alt. Begge kolonner vedrører status i juli 2026.

| Gemte data | Nyledige i april 2026 efter 3 måneder | Nyledige i januar 2026 efter 6 måneder |
| --- | ---: | ---: |
| [2026-09-28](https://github.com/AI-MichelKlos/A-kasseindsigt-dashboard/blob/aac9e837cf7000e2f7e372815b9044b9a866a2e5/data/rm01ak.json) | 36,1 % | 64,7 % |
| [2026-10-22](https://github.com/AI-MichelKlos/A-kasseindsigt-dashboard/blob/f91e58227b984bc14821e3a1663a70fd8be6ff7b/data/rm01ak.json) | 35,6 % | 64,4 % |
| [2026-11-22](https://github.com/AI-MichelKlos/A-kasseindsigt-dashboard/blob/f5b7a13a4dcb2c555372972282df67866f21a2f1/data/rm01ak.json) | 35,5 % | 64,3 % |
| [2026-12-16](https://github.com/AI-MichelKlos/A-kasseindsigt-dashboard/blob/bc0544752e5a6a9aa19696edc843aae822549390/data/rm01ak.json) | 35,4 % | 63,8 % |

Gemmedatoen kan afvige fra STARs udgivelsesdato. Historikken kan vise ændringer i offentliggjorte andele, men den dokumenterer hverken årsagen til hver ændring eller et endeligt tal.
