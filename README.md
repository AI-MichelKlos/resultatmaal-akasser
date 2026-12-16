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
