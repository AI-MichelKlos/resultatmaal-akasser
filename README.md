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

Del 1 viser årsserier for op til tre valg. Standard er I alt, Ingen, Ingen. Ved flere valg har hver gruppe sin graf med fælles skala pr. nedslag. En månedstabel samler grupper og år. Klik på en procentandel for at vælge startmåned i del 2 og 3.

Del 2 sammenholder status efter 3 og 6 måneder, ændringer fra samme måned året før og forskelle fra den officielle total. Standard er seneste måned med begge nedslag. Månedstabellen sammenligner de valgte a-kasser og år samtidigt. Alle a-kasser findes også i en samlet tabel.

Del 3 viser status og separate opdelinger på køn, alder, herkomst eller region. Del 4 viser to tidsserier for ét mål ad gangen. Manglende tal vises aldrig som nul. CSV indeholder begge datoer og alle perioder for de valgte a-kasser.
