# Official-source extraction status — 2 December 2026

## Extracted and staged

- NMC public MBBS search API: all returned pages saved under `data-staging/medical/raw/nmc-api-*.json`.
- DCI dental college search: complete returned directory, including BDS/MDS course rows. Published seat year is **2025–26**, retained explicitly.
- NCISM Ayurveda permission PDF dated 20 November 2026 (504 parsed entries, 2026–27); accessible Unani and Siddha permission PDFs (2025–26). These older lists do not establish current-cycle approval.
- NCH permission status dated 16 October 2026: denied entries excluded.
- VCI recognized and provisionally recognized college PDFs from `https://vci.admissions.nic.in/institutes/`.
- Kerala HSCAP public school directory: all 14 district downloads; Government and Aided schools only. No student records downloaded.
- Karnataka is staged only; live Karnataka hashes remain unchanged. UTs are staged only.

## Still requiring manual official downloads / source updates

1. **AICTE — Engineering, MBA, BBA, Polytechnic:** the old dashboard returned HTTP 404. Obtain official institution/program exports from the current AICTE portal. Drop into:
   - `C:/Users/moune/OneDrive/Desktop/edu-select/data-staging/manual-drop/engineering/`
   - `C:/Users/moune/OneDrive/Desktop/edu-select/data-staging/manual-drop/mba/`
   - `C:/Users/moune/OneDrive/Desktop/edu-select/data-staging/manual-drop/bba/`
   - `C:/Users/moune/OneDrive/Desktop/edu-select/data-staging/manual-drop/polytechnic/`
2. **NIRF 2025:** `https://www.nirfindia.org/Rankings/2025/Ranking.html`; ranking pages and report PDF returned HTTP 403 in the local browser/request client. Drop official exports/PDFs into the corresponding category directories above, or `manual-drop/law/` and `manual-drop/agriculture-veterinary/` under the same repository.
3. **BCI Law:** `https://www.barcouncilofindia.org/info/recognised-universities-colleges` returned HTTP 403. Drop approved-college PDF/export into `C:/Users/moune/OneDrive/Desktop/edu-select/data-staging/manual-drop/law/`.
4. **ICAR agriculture:** `https://www.icar.gov.in/` returned a certificate common-name error; no TLS validation bypass attempted. Drop the accredited institution list into `C:/Users/moune/OneDrive/Desktop/edu-select/data-staging/manual-drop/agriculture-veterinary/`. VCI extraction is complete for the returned PDFs.
5. **Other 26 non-Karnataka states' +2 directories:** Kerala was extracted; nationwide completeness remains unresolved. UDISE+ previously required interactive captcha/session access. Obtain public institution directories only and drop into `C:/Users/moune/OneDrive/Desktop/edu-select/data-staging/manual-drop/puc/`.
6. **More recent NCISM Unani/Siddha and DCI seat matrices:** drop official current-cycle exports into `C:/Users/moune/OneDrive/Desktop/edu-select/data-staging/manual-drop/medical/`.

No manual-drop files were present at the start of this run. Include each export's exact official source URL and publication/academic year. A new export format needs an inspected parser mapping before merge; merely placing an unreviewed file in these directories does not authorize factual defaults or automatic ingestion. BBA must explicitly identify BBA/BMS/BBM/management programs.
