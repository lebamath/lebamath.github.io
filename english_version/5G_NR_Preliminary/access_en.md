---
layout: default
title: "Access"
lang: en
back_url: /index.html?lang=en
---
# Access

## Determining the Band and the Search Frequencies

When a UE is powered on for the first time, it first has to try to connect to a wireless network, so it needs to decide on which frequencies to try to access. According to the 3GPP specification 38.304(f80), clause 5.1.1.2:

The UE shall scan all RF channels in the NR bands according to its capabilities to find available PLMNs.

The UE should scan all the frequency bands it supports to look for frequencies that meet the criteria (for example signal quality, see 38.304(f80) clause 5.2.3.2), and try to achieve time-frequency synchronization and receive the broadcast information, in order to check whether this is a network that its SIM card allows it to access. The PLMN ID (Public Land Mobile Network) mentioned in the original text above is the operator's ID (it is unique among operators worldwide) and is sent to the UE in the SIB carried over the air interface.

**Which bands to search**

According to clause 5.2 of the standard 38.101-1(fm0), the operating bands are specified; an excerpt is shown in Figure 1.

![Figure 1: NR operating bands in FR1](/img/5G_NR_Preliminary/band_synch/NR_operating_bands_in_FR1.png)

*Figure 1: NR operating bands in FR1*

Based on its capabilities, i.e. the bands it supports, the UE searches for the synchronization signal SSB (Synchronization Signal/PBCH block) within these bands.

**Which frequency points to search**
Because each band is fairly wide, searching for the SSB on every possible frequency would require too many search points. For each band, 3GPP therefore selectively specifies a number of frequency points to be searched, called the Synchronization raster, and gives each of them a number called the GSCN (Global Synchronization Channel Number). The relevant formulas are defined in 38.101-1(fm0) Table 5.4.3.1-1, as shown in Figure 2, and a concrete GSCN table is given for each of the operating bands specified above, as shown in Figure 3.

![Figure 2: GSCN parameters for the global frequency raster](/img/5G_NR_Preliminary/band_synch/GSCN_parameters_for_the_global_frequency_raster.png)

*Figure 2: GSCN parameters for the global frequency raster*

![Figure 3: Applicable SS raster entries per operating band](/img/5G_NR_Preliminary/band_synch/Applicable_SS_raster_entries_per_operating_band.png)

*Figure 3: Applicable SS raster entries per operating band*

Take the range from 0 to 3000MHz (3GHz) as an example, e.g. band n3, where GSCN ranges from 4517 to 4693 with a step size of 1. Given a GSCN, we first use the definition in 38.101-1 Table 5.4.3.1-1, GSCN = 3N + (M-3)/2, M=1,3,5, i.e. GSCN = 3N + {-1,0,1}. So, given a GSCN, M and N can be computed:

N = floor((GSCN+1)/3)

Once N is determined:

M = 2\*(GSCN - 3\*N)+3

Once M and N are determined, according to the formula

N \* 1200kHz + M \* 50kHz

the specific frequency at which to search for the SSB is computed.

As can be seen, only three frequency points are searched in every 1200kHz (1.2MHz): at +50kHz, +150kHz and +250kHz.

For the range of 3000 - 24250MHz, there is one SSB frequency point every 1.44MHz.

## Searching for the Synchronization Signal Block (SSB)

Once a specific search frequency has been determined, the UE has to search for the synchronization signal SSB; only after the synchronization signal is found can the subframe boundary be determined.

The structure of the SSB is shown in Figure 4, to make what follows easier to understand.

![Figure 4: SSB](/img/5G_NR_Preliminary/SSB/Time-Frequency_Structure_SSB.png)

*Figure 4: SSB*

Since the boundaries and indices of subframes and OFDM symbols are not yet known, the search is blind, i.e. every position is tried. Therefore, the search is not done in the frequency domain first; instead, the Primary Synchronization Signal PSS (Primary Synchronization Signal) is searched for directly in the time domain. Correlation is generally used to find the position with the largest correlation coefficient, and this position is taken as the start of the PSS signal.

**Over what time range should we search?** Clause 4.1 of 38.213(ff0) specifies:

For initial cell selection, a UE may assume that half frames with SS/PBCH blocks occur with a periodicity of 2 frames.

For initial access, the UE may assume that the SSB periodicity is two frames.

Since one frame is 10 ms, at least 25 ms must be collected to be sure of receiving one complete SSB transmission. If the current band supports two subcarrier spacings in Table 38.101-1(fu0) Table 5.4.3.3-1: Applicable SS raster entries per operating band, the blind search has to be tried for both cases.

### Searching for the PSS

The PSS in the SSB is used for coarse frequency offset estimation and time alignment. Since no actual bit data needs to be decoded, it is enough to compute correlation coefficients in the time domain.

The Matlab reference code [NR Cell Search and MIB and SIB1 Recovery](https://www.mathworks.com/help/5g/ug/nr-cell-search-and-mib-and-sib1-recovery.html) uses the PSS for frequency offset estimation and correction; the procedure for computing the timing offset is:

1) From -90kHz to 90kHz, in steps of half an SSB subcarrier spacing, generate a number of hypothesized large frequency offsets, e.g. -90k,-75k,-60k,-45k,-30k,-15k,0k,15k,30k,45k,60k,75k,90k

2) Use the large frequency offsets above to frequency-shift the received time-domain signal.

3) Downsample. The time-domain signal received so far is oversampled; to reduce the computation of the later searches, it is appropriate to downsample here to a sampling rate that just satisfies the SSB subcarrier spacing ( 20RB $$\times$$ 12RE, so with an FFT size of 256 the minimum sampling rate is 256 $$\times$$ SCS, e.g. 256 $$\times$$ 30k = 7680k samples per second).

4) Slide a window and compute the correlation with the reference signal PSS. Go back to step 2) and repeat for the next large frequency offset, until all large frequency offsets have been traversed.

5) Find the largest of all the correlation coefficients (which of course must also exceed a threshold). The large frequency offset corresponding to this maximum is the estimated coarse frequency offset, and the position of this maximum is the start of the PSS signal in the time domain.

6) Use the coarse frequency offset to apply coarse compensation to the original signal, and then downsample again.

7) On the downsampled data that has been calibrated for the coarse frequency offset, use the CPs of the four PSS/SSS/PBCH OFDM symbols to estimate the fine frequency offset.

8) Use the estimated coarse and fine frequency offsets to correct the frequency offset of the time-domain data that was not downsampled.

9) On the frequency-offset-corrected data that has not been downsampled, slide a window again to compute the PSS correlation coefficients and find the point with the maximum value. At this stage, only the PSS corresponding to the already determined $$N_{\text{ID}}^{(2)}$$ is needed for the correlation.

![Figure 5: PSS search and frequency offset estimation and correction procedure](/img/5G_NR_Preliminary/SSB/pss_cfo_sync_flowchart_en.png){: .fig-70}

*Figure 5: PSS search and frequency offset estimation and correction procedure*

Step 9 above can also be done with less computation: convert the PSS position found on the downsampled signal into the position at the original sampling rate, and then perform a precise search near that PSS position in the frequency-offset-corrected time-domain signal (which is not downsampled at this stage).

Once the position with the largest correlation coefficient is found, the OFDM symbol boundary can be determined. Using the PSS for coarse frequency offset estimation means multiplying the signal by a larger frequency offset before computing the correlation coefficient. Several such larger frequency offsets are tried, so the correlation coefficient has to be computed at each of them, and the best correlation coefficient among all of them is selected. The large frequency offset corresponding to this maximum coefficient is the coarsely estimated frequency offset, which is then used for frequency synchronization, i.e. adjusting the carrier frequency generated by the local device's crystal oscillator to be roughly the same as that of the base station.

In addition, from the way the PSS signal is generated, searching for the PSS also determines the ID within the group of the physical cell ID (0, 1 or 2) $$N_{\text{ID}}^{(2)}$$.

To continue detecting or decoding the PBCH later, compensate the frequency offset of the data obtained (for example 25ms of data) according to the frequency offset determined above.

Note: in the frequency domain, 57 and 56 REs are left as guard bands above and below the PSS, respectively. A filter is applied before searching for the PSS, so if there is a frequency offset, the filter may remove useful in-band PSS signal.

Suppose the center frequency of the SSB is at 0Hz, but there is a frequency offset of 30kHz. The PSS signal is then moved up by 30kHz, while the filter is still designed to be centered at 0 Hz. Without a guard band, part of the high-frequency end of the PSS signal would be filtered out, and useful signal would be lost.

![Figure 6: PSS and filter without frequency offset](/img/5G_NR_Preliminary/SSB/pss_filter_no_cfo_en.png){: .fig-70}

*Figure 6: PSS and filter without frequency offset*

![Figure 7: PSS and filter with a +30kHz frequency offset](/img/5G_NR_Preliminary/SSB/pss_filter_cfo_30khz_en.png){: .fig-70}

*Figure 7: PSS and filter with a +30kHz frequency offset*

(Demo code ：[python: pss dection](https://github.com/taichiorange/leba_math/blob/main/5G_NR_Preliminary/pss_detection/pss_search.py)))

The algorithm about PSS searching and possible false detection, please refer to [Mathematical Derivation of PSS Detection](https://www.wirelesssharenotes.com/english_version/5G_NR_Preliminary/pss_detection_en) 

### Searching for the SSS

Since the PSS has already been found by blind search and the OFDM symbol boundary has been determined, the SSS does not need a blind search: the time-domain signal of symbol 2 (the PSS is in symbol 0) is converted to the frequency domain, i.e. to the subcarrier domain.

In addition, because the SSS is surrounded by the PBCH in the frequency domain, correlation cannot be computed directly in the time domain either, as the performance would not be good. Since extracting and decoding the PBCH/DMRS ultimately also requires converting to the subcarrier (frequency) domain, a time-to-frequency conversion cannot be avoided here anyway.

From the structure of the SSS signal, the group number of the physical cell ID $$N_{\text{ID}}^{(1)}$$ can be derived, with a value from 0 to 335. There is no need to brute-force all 336 possibilities with a blind search; the details are not expanded here.

At this point the physical cell ID has been fully determined. This ID is used in the decoding of almost all later channels, generally in the generation of pseudo-random sequences.

Then, using the time spanned by the PSS and SSS over two OFDM symbols, a fine frequency offset estimate is made, and the signal is compensated with the resulting frequency offset estimate.

Since the SSS is surrounded by the PBCH, the SSS is also used for channel estimation; combined with the DMRS on the PBCH, it yields a good channel estimate, which is used to equalize the PBCH and increase the PBCH decoding success rate.

### Decoding the PBCH

The detailed decoding procedure is not explained here, as it involves a lot of signal processing. This series of articles focuses mainly on the procedures.

**Processing the DMRS of the PBCH:** The DMRS of the PBCH is also a pseudo-random sequence. Its value depends on the PCI, on some bits of the ssb index, and on the half-frame indication (half-frame, i.e. whether it is the first or the second half of the 10 ms frame). The PCI has already been determined when searching for the PSS/SSS. The PCI is included here once more, which is effectively a kind of cross-check: if the PCI determined earlier were wrong, this DMRS would also be wrong, and everything after it would fail, so a wrong PCI is never used. In addition, the PCI modulo 4 is also used to determine the frequency-domain offset of the DMRS, which again cross-checks that the PCI is correct.

Assuming the PCI has been parsed correctly, the DMRS also has to be tried with different ssb index values and the two different half-frame indications. Here the DMRS corresponding to each value of the SSB index and each half-frame indication can be correlated with the received data, and the one with the largest correlation coefficient gives the SSB index (possibly only some bits of the SSB index, depending on the operating frequency, e.g. the low 3 of the 6 bits) and the half-frame indication.

Of course, after the PBCH payload has been decoded successfully, the L1 payload in the PBCH payload (not the MIB) also contains the SSB index and the half-frame indication, which can be used for cross-checking.

**Decoding the PBCH**

How to decode the PBCH is not covered in detail; we assume the PBCH has been decoded successfully and the PBCH payload has been obtained.

**Determining the SFN (system frame number):**

From the decoded PBCH, the L1 payload and the MIB itself give the current frame number (10 ms per frame). The frame number ranges from 0 to 1023, so it takes 10 bits in total: the low 4 bits (LSB 4 bits of SFN (System Frame Number)) are in the PBCH L1 payload, and the high 6 bits are in the MIB. As shown in Figure 8, the first $$\bar A$$ bits are the MIB data and the rest is the additional L1 Payload.

![Figure 8: PBCH](/img/5G_NR_Preliminary/SSB/PBCH_Payload.png)

*Figure 8: PBCH*

The reason for this split is that the low 4 bits represent $$2^4=16$$ frames, 160ms in total, which means that the content of the MIB is the same within 160ms, while the few bits outside the MIB change. The purpose of doing so is as follows:

The receiver needs to know the 160ms boundary and the half-frame boundary early. If all this information were in the MIB, it would have to be handed to the upper layer for ASN parsing after the CRC check passes, which requires interaction between the higher layers and the physical layer and hurts efficiency, because the physical layer needs the SSB index, the half-frame position and the 160ms boundary promptly. Even though the MIB is small (e.g. 24 bits) and the physical layer could parse the MIB bit by bit directly, from the point of view of the division of responsibilities, the person implementing the physical layer would have to understand the structure of the RRC message, which does not seem appropriate for isolation between layers.

In addition, the RRC layer does not need to generate a MIB every 10ms, which avoids frequent interaction between the higher layer (RRC) and the physical layer: architecturally, the RRC layer may not be on the same processor as the physical layer, so unnecessary data exchange should be reduced.

So before parsing the MIB data, all we know is which 160ms period we are in, which cannot be used for anything yet. What we need now is to determine the frame boundary as soon as possible, and hence the slot boundary, so that other broadcast information can be received afterwards.

**Determining the half frame:** To determine the boundary of the 10ms frame, we first need to know whether we are in the first or the second half of a frame (10ms), because the SSB is sent within 5ms and may be in either half frame. As mentioned earlier, both the DMRS and the L1 payload of the PBCH carry the half-frame indication, so we can now also determine which half frame it is. Next we need to determine the relative position within the 5ms.

**Finally determining the frame boundary / slot boundary:** An SSB can be sent several times within a 5ms period, each corresponding to a different beam direction. Where each SSB is in the time domain is calculated from the SSB index using a 3GPP formula. These formulas are clearly specified in clause 4.1 (Cell search) of 38.213(FF0). A formula like this one determines the symbol an SSB is on (relative to the start of the 5ms): $$\{2,8\}+14\dot n$$, where each value of n corresponds to two SSB positions, so floor(ssbIndex/2) is n. This is only one case; there are other specific formulas, but once the operating frequency and the subcarrier spacing are determined, the formula is uniquely determined.

The low 3 bits of the SSB index ($$i_{\text{SSB}}$$) were already determined when decoding the DMRS of the PBCH. In addition, the PBCH L1 payload contains three bits that are the high 3 bits of the SSB index. Since there are at most 64 SSBs, 6 bits are enough. If the number of SSBs is less than 64, say 32, only two bits need to be parsed from the L1 payload.

At this point, the 160ms boundary, the frame boundary, the slot boundary and the symbol boundary have all been determined. The only thing still unknown is the specific frame ID (the high 6 bits are missing; they are in the MIB payload and can only be obtained by ASN parsing of the MIB).

### Parsing the MIB

```
MIB ::= SEQUENCE {
  systemFrameNumber                   BIT STRING (SIZE (6)),
  subCarrierSpacingCommon             ENUMERATED {scs15or60, scs30or120},
  ssb-SubcarrierOffset                INTEGER (0..15),
  dmrs-TypeA-Position                 ENUMERATED {pos2, pos3},
  pdcch-ConfigSIB1                   INTEGER (0..255),
  cellBarred                          ENUMERATED {barred, notBarred},
  intraFreqReselection                ENUMERATED {allowed, notAllowed},
  spare                               BIT STRING (SIZE (1))
}
```

**Table 1: Number of bits in the NR MIB**

| **Parameter** | **Bits** |
| --- | --- |
| systemFrameNumber | 6 |
| subCarrierSpacingCommon | 1 |
| ssb-SubcarrierOffset | 4 |
| dmrs-TypeA-Position | 1 |
| pdcch-ConfigSIB1 | 8 |
| cellBarred | 1 |
| intraFreqReselection | 1 |
| spare | 1 |
| **Total** | **23** |

Note: the MIB itself is 23 bits (see Table 1), but this MIB is embedded in the RRC message BCCH-BCH-Message, which has one extra leading bit indicating whether it is a MIB or another kind of message (not discussed in this article, so its name is ignored). So what comes out of the PBCH is 23+1+8=32 bits, where the last 8 bits are 4 (LSB SFN) + 1 (half frame) + 3 (SSB Index).

From the systemFrameNumber field in the MIB, we can assemble the complete current System Frame Number (SFN). At this point, time alignment is completely determined. Next, more broadcast information has to be received, namely SIB1 (System Information Block Type1).

## Receiving SIB1

Next the broadcast information SIB1 has to be received. SIB1 is transmitted on the PDSCH, so the DCI has to be found on the PDCCH first before the SIB1 on the PDSCH can be received.

So where should the PDCCH be searched for?

### Determining Where to Search for the PDCCH DCI

**CORESET versus Search Space**
See Table 2. A CORESET defines a block on the time-frequency resource grid and its format: it defines the size of the block but not its position in time. The position in time of this block is defined by the Search Space.

**Table 2: CORESET vs. Search Space**

|  | **CORESET** | **Search Space** |
| --- | --- | --- |
| What it defines | Frequency-domain RB position; duration (1--3 OFDM symbols); CCE/REG mapping; whether interleaving is used; beam | Monitoring periodicity and offset; monitored slots and starting symbol; aggregation levels and the number of candidates for each level; DCI formats to be detected; Common or UE Dedicated |

**Determining the subsequent subcarrier spacing and RB boundary:** The subcarrier spacing used by the SSB is independent of the subcarrier spacing of the subsequent information, so the subCarrierSpacingCommon field in the MIB tells which subcarrier spacing is used afterwards.

In addition, the RB boundary of the SSB may not be aligned with the RB boundary of the subsequent information, so the UE needs to be told by how many subcarriers the RB boundary of the SSB differs from the subsequent RB boundary (the definition of this subcarrier spacing differs between cases and is described in detail in clause 7.4.3.1 "Time-frequency structure of an SS/PBCH block" of 38.211-h40). This is called $$k_{\text{SSB}}$$ and is determined by SubcarrierOffset; in some cases, one bit in the PBCH L1 payload is also needed to finally combine into $$k_{\text{SSB}}$$.

Now that the RB boundary used by the subsequent information has been located, the next thing to determine is in which frequency band and on which OFDM symbols the information to be searched for lies.

**Determining the range and position of the PDCCH search**

This information is in pdcch-ConfigSIB1 in the MIB. pdcch-ConfigSIB1 expands further to:

```
PDCCH-ConfigSIB1 ::=                SEQUENCE {
  controlResourceSetZero              ControlResourceSetZero,
  searchSpaceZero                     SearchSpaceZero
}
```

Both fields above are 4 bits each, with values from 0 to 15. The beginning of chapter 13 of 38.213-h50 describes how to use these two fields: in effect, each of them is used to look up an entry in one of two tables, and the value of the field is the index into the table.

For determining ControlResourceSetZero there are several cases:

1) Without shared spectrum channel access in FR1 and FR2-1: pick one table from table 13-1 to 13-10 of 38.213-h50.

2) With shared spectrum channel access in FR1: pick one table from table 13-1A to 13-4A of 38.213-h50.

3)  for FR2-2: use table 13-10A of 38.213-h50

For determining SearchSpaceZero, use one of Tables 13-11 to 13-15A of 38.213-h50.

Which table to use is not directly related to the two fields above; it is determined from the frequency, subcarrier spacing, total bandwidth and so on.

Figure 9 below, taken from the sharetechnote website, summarizes this well:

![Figure 9: Common Search Space/CORSET 0](/img/5G_NR_Preliminary/SIB1/NR_CommonSearchSpace_Type0_PDCCH_05.png)

*Figure 9: Common Search Space/CORSET 0*

**Note** that the CORESET Multiplexing pattern is the information found in the corresponding row after looking up the table with the high four bits, i.e. ControlResourceSetZero; when choosing the table there is also an option Min BW (minimum bandwidth), which is related to the band: the standard specifies the bandwidths supported by each band, e.g. Table 38.101-1 v17.5 - Table 5.3.5-1 Channel Bandwidths for Each NR band : FR1.

As an example of how to determine the PDCCH search position, suppose SSB SCS = 30K, and the subsequent SCS determined in the MIB, i.e. the PDCCH SCS, is 30KHz; together with information such as the operating band, we determine that 38.213 Table 13-4 is to be used.

Suppose the high 4 bits of pdcch-ConfigSIB1, i.e. ControlResourceSetZero, are 0; then we look at the first row, i.e. Index = 0, of the table shown in Figure 10.

![Figure 10: 38.213 Table 13-4](/img/5G_NR_Preliminary/SIB1/corset0_table_38.213-table_13-4.png)

*Figure 10: 38.213 Table 13-4*

**Determining the starting frequency position and the number of RBs:** So far we only have the frequency-domain position of the SSB, so the frequency-domain position of the PDCCH search that is determined next, i.e. the frequency-domain position of CORESET 0, is determined with the frequency position of the SSB as the reference point. The offset field in table 13-1 to table 13-10 of 38.213 specifies the frequency-domain offset relative to the SSB, as in the rightmost column of the table in Figure 10, in units of RBs.

The definition of Offset is given at the beginning of chapter 13 of 38.213-h50:

the offset in Tables 13-1 through 13-10A is defined with respect to the SCS of the CORESET for Type0-PDCCH CSS set from the smallest RB index of the CORESET for Type0-PDCCH CSS set to the smallest RB index of the common RB overlapping with the first RB of the corresponding SS/PBCH block. The SCS of the CORESET for Type0-PDCCH CSS set is provided by subCarrierSpacingCommon for FR1 and FR2-1 and same as the SCS of the corresponding SS/PBCH block for FR2-2

The above specification shows that this offset is the difference between the first RB of the SSB that overlaps a CRB and the smallest RB index of the CORESET, i.e. the difference between the start position of the SSB and the start position of the CORESET; a schematic is shown in <!-- TODO: the reference in the source is empty; the figure reference is missing -->.

Once the starting position in the frequency domain has been determined, the number of RBs in the frequency domain has to be determined. This is given by the column Number of RBs $$N_{\text{RB}}^{\text{CORESET}}$$ of the table in Figure 10, for example 24 RBs. The unit of these RBs is the subsequent subcarrier spacing specified in the MIB.

**Determining the starting time position and the number of symbols:** Now the time domain, i.e. the number and the positions of the OFDM symbols. The number is also determined from the column Number of Symbols $$N_{\text{symb}}^{\text{CORESET}}$$ of the table in Figure 10. But this table does not contain the starting position of the OFDM symbols; that information is in a second table. To decide which specific table to use as the second table, the field "SS/PBCH block and CORESET multiplexing pattern" of the first table is needed; together with the operating band, subcarrier spacing and so on, the specific second table is uniquely determined.

Continuing the example above: since this is FR1 and the "SS/PBCH block and CORESET multiplexing pattern" is 1, we can determine that Table 13-11 of 38.213 is used, as shown in Figure 11.

According to the specific value of the 4 bits of searchSpaceZero in the MIB, find the corresponding row in this table, and the starting symbol position can be determined (it is also used to determine on which slots to search).

![Figure 11: 38.213 table 13-11](/img/5G_NR_Preliminary/SIB1/searchSpace_table_38.213-table_13-11.png)

*Figure 11: 38.213 table 13-11*

**Determining the slot:** According to the description in chapter 13 of 38.213, the time position for searching Type0-PDCCH is further determined from this slot value: $$O \cdot 2^\mu + \lfloor i\cdot M \rfloor$$, where:

$$i$$ is the index of the corresponding SSB beam, i.e. which SSB it is, with a value from 0 to $$k_{\text{SSB}}-1$$.

$$O$$ (base offset): $$O$$ is the starting reference offset of Type0-PDCCH within a 20ms period, and determines from which slot the PDCCH monitoring of the first SSB beam ($$i=0$$) starts. Note that its value is fixed to be in units of slots (1ms) at a 15 kHz subcarrier spacing (SCS) (so in the formula it has to be multiplied by $$2^\mu$$ to convert to slots at the actual SCS of CORESET 0).

$$M$$ (step scaling factor): $$M$$ is the progression step factor of the SSB beam index; it determines how the PDCCH monitoring slots corresponding to the individual beams advance and are packed in time as the beam index $$i$$ increases.

Because Type0-PDCCH and SSB beams have a one-to-one or one-to-many correspondence, the periodicity of Type0-PDCCH is the same as the SSB periodicity, i.e. 20ms, 2 frames. So next we have to determine which 20ms we are in, i.e. whether it is the 20ms starting at an even frame or the 20ms starting at an odd frame:

$$
[(O \cdot 2^\mu + \lfloor i\cdot M \rfloor)/N_{\text{slot}}^{\text{frame},\mu}] \operatorname{mod} 2
$$

If the expression above equals 0, it is at the beginning of an even frame; if it is 1, it is at the beginning of an odd frame.

Next, the specific slots have to be determined, i.e. which slots in the even or odd frame. The first slot is at

$$
n_0= (O \cdot 2^\mu + \lfloor i\cdot M \rfloor) \operatorname{mod} N_{\text{slot}}^{\text{frame},\mu}
$$

Two consecutive slots have to be monitored, i.e. slots $$n_0$$ and $$n_0+1$$.

**Remark:** It should be explained that Type0-PDCCH CSS (Common Search Space) is the name given to the PDCCH CSS used to receive SIB1, to distinguish it from PDCCH CSSs for other purposes; for example there are also Type1-PDCCH CSS (for MSG2/MSG4) and Type2-PDCCH CSS (Paging). The name Type0-PDCCH CSS (Common Search Space) is also used later to decide how to search for the DCI (for example with which aggregation levels to search).

### Blind Search for the DCI

We have determined above on which slots and on which time-frequency resources to search for the DCI. Because the DCI is searched for by blind search, and the DCI has different CCE aggregation levels, all of these levels also have to be tried.

The detailed definitions of the CCE, the CCE aggregation levels and the arrangement of the CCEs are in clause 7.3.2 Physical downlink control channel (PDCCH) of 38.211-fa0 and are not introduced in detail in this article.

Clause 10.1 of 38.213-ff0 describes the PDCCH procedure, including the CCE aggregation levels supported by the Type0-PDCCH CSS (Common Search Space). The CCE aggregation levels supported by the Type0-PDCCH CSS (Common Search Space) specified by searchSpaceSIB1 are defined in Table 10.1-1 of 38.213-ff0.

For all aggregation levels, the UE has to blindly search all possible candidates and their positions. The number of candidates is defined in the second column of Table 10.1-1 of 38.213-ff0. The positions are defined by the formula in clause 10.1 of 38.213-ff0:

$$
L \cdot \left\{ \left( Y_{p, n_{\text{s,f}}^{\mu}} + \left\lfloor \frac{m_{s, n_{\text{CI}}} \cdot N_{\text{CCE}, p}}{L \cdot M_{s, \text{max}}^{(L)}} \right\rfloor + n_{\text{CI}} \right) \bmod \left\lfloor N_{\text{CCE}, p} / L \right\rfloor \right\} + i
$$

This formula defines the indices of the CCEs to be searched for a given aggregation level. Here $$L$$ is the aggregation level and $$M_{s, \text{max}}^{(L)}$$ is the number of candidates to search, i.e. the second column of Table 10.1-1 of 38.213-ff0. The idea of this formula is to distribute the candidates evenly over all CCEs.

$$N/L$$ indicates how many aggregations of this kind there are for aggregation level $$L$$.

$$(N/L)/M$$ is the distance (in number of aggregations) between adjacent candidates when there are $$M$$ candidates.

$$m=0,1,\cdots,M-1$$ is the index of the candidate.

The modulo operation that follows ensures that the result does not exceed the total number of aggregations $$\left\lfloor N / L \right\rfloor$$. In the case of CSS, both $$Y$$ and $$n$$ are 0.

### Determining the PDSCH Resources and Location

After DCI 1\_0 is decoded correctly, it contains the information used to receive the PDSCH.

| **Field (Item)** | **Bits** |
| --- | --- |
| Frequency domain resource assignment | Variable |
| Time domain resource assignment | 4 |
| VRB-to-PRB mapping | 1 |
| Modulation and coding scheme | 5 |
| Redundancy Version | 2 |
| System Information Indicator | 1 |
| Reserved | 15 |

Among them, FDRA and TDRA (Frequency domain resource assignment, Time domain resource assignment) tell the frequency-domain and time-domain resources respectively, i.e. from which RB to which RB and from which OFDM symbol to which OFDM symbol.

According to Table 5.1.2.1.1-1 of 38.214-fg0: Applicable PDSCH time domain resource allocation, in which the first row corresponds to the SI-RNTI, the "PDSCH time domain resource allocation to apply" is obtained from the column SS/PBCH block and CORESET multiplexing pattern (the information is obtained from the coreset table of the MIB, e.g. the second column of table 13-4 of 38.213). Then one of three tables is chosen: the corresponding table of 38.214-fg0, "Table 5.1.2.1.1-2: Default PDSCH time domain resource allocation A for normal CP", or "Table 5.1.2.1.1-4: Default PDSCH time domain resource allocation B", or "Table 5.1.2.1.1-5: Default PDSCH time domain resource allocation C". This is used to determine the TDRA.

Note that to decode the PDSCH, the position of the DMRS has to be known; this position is told to the UE by the field dmrs-TypeA-Position in the MIB.

The frequency domain is determined not by table lookup but by a mathematical algorithm, the Resource Indication Value (RIV), which is used to parse the field Frequency domain resource assignment in DCI 1\_0. This formula is described in clause 5.1.2.2.2 Downlink resource allocation type 1 of 38.214-fg0. The length of the field Frequency domain resource assignment in DCI 1\_0 is defined in clause 7.3.1.2.1 Format 1\_0 of 38.212-fd0, where the parameter $$N_{\text{RB}}^{\text{DL,BWP}}$$ is the number of RBs of CORESET 0. That is, the frequency-domain range of the SIB1 PDSCH is the frequency-domain range of CORESET 0, although within this range the frequency-domain resources allocated to the SIB1 PDSCH may be fewer than the frequency-domain width of CORESET 0. The starting position in the frequency domain is determined in the DCI, relative to RB 0 of CORESET 0.

VRB-to-PRB mapping tells whether interleaving is applied in the frequency domain to combat frequency-selective fading.

Modulation and coding scheme is used to determine the MCS of the PDSCH.

Redundancy Version is used to determine the redundancy version.

System Information Indicator indicates whether the corresponding PDSCH is SIB 1 or other SI. This tells the upper layer how to parse the PDSCH data, and also lets the UE skip PDSCHs it does not need to parse: for example, while waiting to receive SIB1, if the received DCI says that what follows is SI, the UE does not need to receive the corresponding PDSCH, saving UE power.

Now all the information needed to receive the PDSCH of SIB1 has been obtained.

How to receive the PDSCH channel is not expanded on here; that could be a topic of its own.

## PRACH

### Determining the PRACH Frequency Location and Number of RBs

So far, the uplink frequency-domain resources have not been determined, so the uplink frequency-domain position and bandwidth are given in the field locationAndBandwidth of SIB1
servingCellConfigCommon →   uplinkConfigCommon →   initialUplinkBWP→      genericParameters, which is called the Initial Uplink BWP. In addition, there is a parameter subcarrierSpacing that tells the subcarrier spacing.

Next, within this Initial Uplink BWP, the frequency-domain position and bandwidth of the RACH have to be determined.

**Determining the starting frequency position of the PRACH:** In SIB1 → ServingCellConfigCommon → uplinkConfigCommon → initialUplinkBWP →  rach-ConfigCommon →rach-ConfigGeneric there are two fields: msg1-FrequencyStart and msg1-FDM.

msg1-FrequencyStart: indicates the relative position within the initial uplink BWP; this is the starting frequency position of the RACH. Starting from this position there can be multiple positions (called ROs: RACH Occasions) to choose from for sending the RACH. How many ROs there are depends on the second parameter, msg1-FDM, which indicates how many ROs are frequency-multiplexed in parallel in the frequency domain on one determined time-domain resource. Note in particular that there are also cases with multiple ROs in the time domain, so the SSB-to-RO mapping described next includes the ROs in the time domain: when mapping to SSBs, first the M frequency-domain ROs at the same time instant are traversed, then the RO at the next time instant, then the next slot in which PRACH can be sent, then the next system frame in which PRACH can be sent.

Which position (i.e. which RO) the UE chooses to send the PRACH on is related to the SSB: the index of the strongest SSB found is $$i_{\text{SSB}}$$, and then the RO to use is determined according to SIB1 → ServingCellConfigCommonSIB → uplinkConfigCommon → initialUplinkBWP →  rach-ConfigCommon → ssb-perRACH-OccasionAndCB-PreamblesPerSSB.

The first half of this field indicates ssb-perRACH-Occasion, i.e. how many SSBs correspond to each RO. For example, OneEigth means one RO corresponds to 1/8 SSB, i.e. once an SSB has been selected there are 8 RO positions to choose from; eight means one RO corresponds to 8 SSBs, i.e. 8 SSBs share one RO position. By the way, the second half of this field, CB-PreamblesPerSSB, is not used to determine the frequency position; it indicates the number of RACH codes allocated to one SSB for contention-based access, and within the allocated number the UE randomly selects one code to initiate the PRACH.

**Determining the frequency bandwidth of a single PRACH RO:**
Once the starting frequency position has been determined, the next question is how much bandwidth is occupied in the frequency domain. For this the PRACH format has to be determined: there are long formats, short formats and other different formats. In SIB1 there is a field ServingCellConfigCommon→UplinkConfigCommon→initialUplinkBWP→ rach-ConfigCommon→RACH-ConfigGeneric→prach-ConfigurationIndex; with this field, depending on whether the band is FR1 and whether it is TDD or FDD, a table is selected: Table 6.3.3.2-2 or Table 6.3.3.2-3 of 38.211(h40). After the table is selected, the row is found in the table using the field prach-ConfigurationIndex above as the index. Whether it is TDD or FDD is determined from the current band told by the field downlinkConfigCommon → frequencyInfoDL → frequencyBandList[] →freqBandIndicatorNR in SIB1: according to the band, check in table 5.2-1 in clause 5.2 of 38.101-1(fm0) by band number whether it is FDD or TDD.

Next let us look at the specific content of Table 6.3.3.2-2 of 38.211(h40); an excerpt of this table is shown in Figure 12. Our goal now is to find the bandwidth occupied by the PRACH in the frequency domain. This table tells us the Preamble format used by the PRACH; different formats have different bandwidths, which are specified in Table 6.3.3.1-1 and Table 6.3.3.1-2 of 38.211(fa0), as shown in Figure 13.

![Figure 12: PRACH:Random access configurations](/img/5G_NR_Preliminary/PRACH/38.211_Table_6.3.3.2-2.png)

*Figure 12: PRACH:Random access configurations*

Depending on the Format, the computation of the PRACH frequency-domain bandwidth differs slightly:

a) For Format 0/1/2/3, it is enough to know which Format it is, and the bandwidth can be computed directly from two entries in the table: $$L_{\text{RA}} \times \Delta f^{\text{RA}}$$, where $$L_{\text{RA}}$$ is the number of PRACH subcarriers and $$\Delta f^{\text{RA}}$$ is the PRACH subcarrier spacing. Note that this is not the subcarrier spacing subcarrierSpacing of the Initial Uplink BWP looked up earlier; the PRACH subcarrier spacing is defined independently.

b) For Format A/B/C, the formula is still $$L_{\text{RA}} \times \Delta f^{\text{RA}}$$, but here $$\Delta f^{\text{RA}} = 15 \cdot 2^{\mu}$$, where $$\mu$$ is given by the field msg1-SubcarrierSpacing in SIB1, i.e. the PRACH subcarrier spacing is given directly, whereas for Format 0/1/2/3 it is fixed by the standard. It is defined in SIB1→ServingCellConfigCommon→uplinkConfigCommon→initialUplinkBWP→rach-ConfigCommon→msg1-SubcarrierSpacing. Note that in Release 16 this field carries "-- Cond L139", i.e. this field only appears in SIB1 when the PRACH has $$L_{\text{RA}}=139$$.

Remark: The number of PRACH subcarriers defined here is defined in terms of the PRACH subcarrier spacing, whereas the subcarrier spacing of the uplink BWP is defined in SIB1 servingCellConfigCommon →   uplinkConfigCommon →   initialUplinkBWP→      genericParameters→subcarrierSpacing. To align the subcarrier spacings of the uplink and downlink BWPs, if the bandwidth the PRACH needs is not an integer multiple of the uplink BWP subcarrier spacing, it has to be rounded up. The rounded value is defined in $$N_{\text{RB}}^{\text{RA}}$$ of Table 6.3.3.2-1 of 38.211(fa0), and it is basically computed by the following formula:

$$
N_{\mathrm{\text{RB}}}^{\text{RA}} = \left\lceil \frac{L_{\text{RA}} \cdot \Delta f^{\text{RA}}}{12 \cdot \Delta f} \right\rceil
$$

Here 12 is the number of subcarriers in one RB, which is a constant.

Of course, to achieve greater isolation between the PRACH frequency-domain bandwidth and other uplink frequency-domain resources, the standard may make this $$N_{\mathrm{\text{RB}}}^{\text{RA}}$$ different from the result of the formula above. Since the standard gives it directly in a table, the PRACH spectrum width (including what the PRACH actually uses and any guard bands left) can in fact be specified quite arbitrarily.

**Determining the total frequency bandwidth of all PRACH ROs:**

SIB1 → ServingCellConfigCommon → uplinkConfigCommon → initialUplinkBWP →  rach-ConfigCommon →rach-ConfigGeneric→ msg1-FDM  indicates the total number of ROs in the frequency domain, so $$N_{\text{msg1-FDM}} \times N^{\text{RA}}_{\text{RB}}$$ is the total frequency bandwidth of all ROs.

### Determining the PRACH Duration and Position in the Time Domain

**Duration of a single PRACH:** It is determined by the format; different formats have different durations. The duration is defined in Table 6.3.3.1-1 and Table 6.3.3.1-2 of 38.211(fa0), as shown in Figure 13.

First a basic PRACH sequence (Sequence) is defined, whose duration is denoted $$T_{\text{SEQ}}$$. By the basic principles of signal processing, this duration is the reciprocal of the PRACH subcarrier spacing. For example, for a PRACH subcarrier spacing of 15KHz, the length of one period is:

$$
T_{\text{SEQ}} = \frac{1}{\Delta f^{\text{RA}}}
$$

![Figure 13: PRACH preamble formats](/img/5G_NR_Preliminary/PRACH/38.211-Table-6.3.3.1-1_and_-2.png)

*Figure 13: PRACH preamble formats*

A PRACH consists of one or more sequences of length $$T_{\text{SEQ}}$$, as shown in Figure 14 (this figure is from the website www.sharetechnote.com). Each blue rectangle in the figure is a sequence of length $$T_{\text{SEQ}}$$. How many such long sequences make up a complete PRACH is told by the information $$N_u$$; $$N_u$$ is given in the table in Figure 13. For example, for Format 2, $$N_u = 4\cdot 24576 \kappa$$, which means 4 sequences, and the $$24576\kappa$$ that follows is exactly one basic PRACH sequence (Sequence):

$$
24576\kappa = \frac{1}{1.25\text{kHz}} \times 15\text{kHz}\times 2048 \kappa
$$

Here, according to the standard, $$\kappa = 64$$, so $$\Delta f_{\text{max}}\cdot N_{\text f} = 480\text{k}\cdot 4096 =15\text{k} * 2048\kappa$$; this is the maximum sampling rate used by the standard, and the expression above gives the time span in terms of this sampling rate.

The other Formats are analyzed and understood in the same way.

The red rectangles in the figure are the cyclic prefix (CP); its length is also given in the Format table, as $$N_{\text{CP}}^{\text{RA}}$$.

The green rectangles in the figure are the guard period (GP). The duration of the guard period is not specified directly in the standard but is derived from other parameters.

![Figure 14: Preamble formats, from www.sharetechnote.com](/img/5G_NR_Preliminary/PRACH/NR_RACH_PreambleFormat_All_01.png)

*Figure 14: Preamble formats, from www.sharetechnote.com*

**Determining the starting position in the time domain:**

1) Determine in which frame or frames there is PRACH, i.e. in which 10ms periods there is PRACH. The column $$n_{\text f}\operatorname{mod} x = y$$ in Table 38.211(h40) 6.3.3.2-2/3/4 gives two values, x and y. x is the length of the period, in system frames (10ms); for example x = 16 means the period is 160ms, i.e. the opportunities for sending PRACH repeat every 160ms. y is the offset, in system frames, within this period at which PRACH can be sent. For example, with x=16, y =1, the PRACH transmission window repeats with a period of 160ms, and there is an opportunity to send PRACH in the second 10ms of each 160ms. It should also be mentioned that some rows give two
y values, meaning there are two opportunities within one period.

2) Determine the offset within the frame (10ms)

2a) For FR1: According to the column "Subframe number" of Table 38.322(h40) Table 6.3.3.2-2 and Table 6.3.3.2-3, determine in which subframe (subframe, 1ms) of the frame (10ms) it is, with a value from 0 to 9. Note that there may be multiple values, which means that PRACH can be sent in multiple subframe positions within a 10ms period. For example, in row 25 the Subframe number has the values 0,2,4,6,8, i.e. PRACH can be sent in all even subframes.

2b) For FR2: According to the column "Slot number" of Table 38.211(h40) Table 6.3.3.2-4, determine in which slot of the frame (10ms) it is, with values up to 39. According to the description in clause 6.3.3.2 of 38.211(h40):

For the purpose of slot numbering in the tables, the following subcarrier spacing shall be assumed:

- 15 kHz for FR1

- 60 kHz for FR2.

This "slot number" determines the time in the time domain according to the SCS specified above.

3) Next, within the subframe determined above (for FR1) or the 15kHz or 60kHz slot (for FR2), determine the position of the PRACH slot (the slot duration corresponding to the PRACH subcarrier spacing).

3a) For FR1: According to the column "Number of PRACH slots within a subframe" of Table 38.211(h40) Table 6.3.3.2-2 and Table 6.3.3.2-3: because RACH formats 0/1/2/3 are long formats that span multiple subframes, the field "Number of PRACH slots within a subframe" is invalid for them. For short formats such as A1, this field takes the value 1 or 2. If it is 1, it means the last of the slots determined by the PRACH SCS within one subframe. If the field "Number of PRACH slots within a subframe" is 2, it means that both slots corresponding to the PRACH SCS are slots in which PRACH can be sent.

3b) For FR2: According to the column "Number of PRACH slots within a 60 kHz slot" of Table 38.211(h40) Table 6.3.3.2-4, which indicates how many PRACH slots corresponding to the PRACH subcarrier spacing there are within one determined 60kHz slot; the value is also 1 or 2. If it is 1, it means the last of the slots determined by the PRACH SCS within one 60kHz slot. If it is 2, it means that both slots corresponding to the PRACH SCS are slots in which PRACH can be sent.

**Total duration of one PRACH:** Because long formats span slots or subframes, the total duration of one PRACH is the "**Duration of a single PRACH**" mentioned above.

For short formats, there can be multiple PRACH transmission positions and occasions within one slot (note that this does not mean the slot duration corresponding to the PRACH SCS) or subframe. Therefore, the total duration of one PRACH has to be specified in numbers of symbols: the field "$$N_{\text{dur}}^{\text{RA}}$$PRACH duration" in Table 38.211(h40) Table 6.3.3.2-2/3/4 specifies the total duration occupied, in units of the number of symbols of the PRACH SCS. Combined with the "Staring Symbol" in the same table, the duration of these symbols can be known, and then from the duration of one PRACH (including the cyclic prefix CP) specified in Table 6.3.3.1-2 of 38.211(h42), the duration of the Guard Gap can be computed.

Because there can be multiple PRACH transmission positions and occasions within one slot (note that this does not mean the slot duration corresponding to the PRACH SCS) or subframe, in addition to the total duration discussed above there is another parameter that specifies how many positions there are: "$$N_{\text t}^{\text{RA,slot}}$$ number of time-domain PRACH occasions within a PRACH slot".

Therefore, the total duration of the positions in which PRACH can be sent within a slot or subframe is $$N_{\text{dur}}^{\text{RA}} \times N_{\text t}^{\text{RA,slot}}$$ symbols of the PRACH SCS.

### Determining the PRACH Sequence

On a determined Rach Occasion, at most 64 different PRACH preamble sequences can be used (defined in clause 6.3.3.1 of 38.211 h40: There are 64 preambles defined in each time-frequency PRACH occasion). How many are available is determined by SIB1 → ServingCellConfigCommon → uplinkConfigCommon → initialUplinkBWP →  rach-ConfigCommon → totalNumberOfRA-Preambles, with a value from 1 to 63; if 64 are available, this field does not appear, i.e. the default is 64.

These available PRACH sequences are distributed evenly among the corresponding SSBs. For example, if 4 SSBs correspond to one occasion, the total available sequences are distributed evenly among the 4 SSBs, i.e. whichever SSB index the UE detects, it can only use the PRACH sequences corresponding to it.

To generate the sequence to be sent, some parameters are needed. According to the formula in clause 6.3.3.1 Sequence generation of 38.211(h40), we need to determine the parameters root($$u$$) and cyclic shift($$C_{\text v})$$.

**Determining root $$u$$ and $$C_v$$ :**

SIB 1 has the following parameter,

SIB1 → ServingCellConfigCommon → uplinkConfigCommon → initialUplinkBWP →  rach-ConfigCommon → prach-RootSequenceIndex.

According to the value of prach-RootSequenceIndex, the corresponding $$u$$ is found in Table 38.211(h40) Table 6.3.3.1-3/4/4A/4B; note that the $$i$$ in the table is the prach-RootSequenceIndex.

This determines the parameter $$u$$. Once a $$u$$ has been determined, $$C_v$$ is computed according to the formula defined in clause 6.3.3.1 of 38.211(h40), and the number of $$C_v$$ values can also be known. If, for this $$u$$, the number of $$C_v$$ values is not enough to cover the number of available PRACH preambles mentioned in the previous section, the next $$u$$ has to be found.

Finding the next $$u$$ is not done by directly adding one to $$u$$ to get the next $$u$$; instead, prach-RootSequenceIndex is incremented by one, i.e. the next $$u$$ is taken directly from the table in order. This new $$u$$ and the $$u$$ determined before are not related by a numerical difference of "1".

How $$C_v$$ is determined mathematically is not expanded on here.

### Generating the PRACH Signal

According to all the parameters determined above, a single PRACH sequence can be generated using the formula in clause 6.3.3.1 of 38.211(h40); this is in the frequency domain.

Then the time-domain PRACH signal is generated according to the formula in clause 5.3.2 of 38.211(h40). This time-domain generation formula is somewhat complicated and is not expanded on here.

### Other Information Implicitly Carried by the PRACH

Large Message 3 or small Message 3: If the multiple preambles corresponding to one SSB are divided into two groups, A and B, group A indicates a small Message 3 and group B indicates a large Message 3. The UE uses this grouping to tell the base station in advance whether to allocate more or fewer resources for the subsequent message 3. RACH-ConfigCommon in SIB1 has three related parameters, which are not explained in detail and are only listed here for reference: ra-Msg3SizeGroupA, messagePowerOffsetGroupB, numberOfRA-PreamblesGroupA.

## PRACH Detection at the Base Station

The base station performs blind detection at all positions where a PRACH may be initiated, generally searching by correlation. After a PRACH is found, the following parameters can be determined:

RAPID (Random Access Preamble ID): computed from the detected $$(u,C_v)$$; it is in fact the index of the preamble within an RO, with a value in [0,63]. It is returned to the UE in the subsequent MSG2 RAR, for the UE to check whether it corresponds to the Preamble it sent.

RA-RNTI: computed from the position of the first symbol of the RO (RACH Occasion), the slot position and the frequency-domain position, according to the formula specified in clause 5.1.3 of 38.321(h40).

SSB Index: from the RO position and which preamble it is, the index of the SSB can be determined; this is used for beamforming of the subsequent downlink signals.

Power: the received energy, later used to compute the TPC (Transmit Power Control), which tells the UE in MSG2 to increase or decrease its transmit power.

Round-trip delay: used to compute the Timing Advance, which tells the UE how much earlier to transmit so that the signal arrives at the base station aligned with the slot boundary.

## Base Station Sending MSG 2

For the sending procedure, refer directly to the receiving procedure in the next section.

## UE Receiving Message 2

After sending the PRACH, the UE prepares to receive Message 2. Message 2 is generally called the RAR (Random Access Response). It is sent within a period after the PRACH transmission ends, and the base station decides at what specific time to send within this period. This is called the transmission time window (Window), and the length of the window is determined by the following parameter:

SIB1 → servingCellConfigCommon → uplinkConfigCommon
→ initialUplinkBWP → rach-ConfigCommon
→ rach-ConfigGeneric → ra-ResponseWindow

The start time of the window is described in clause 8.2 of 38.213(h50):

The window starts at the first symbol of the earliest CORESET the UE is configured to receive PDCCH for Type1-PDCCH CSS set, as defined in clause 10.1, that is at least one symbol, after the last symbol of the PRACH occasion corresponding to the PRACH transmission, where the symbol duration corresponds to the SCS for Type1-PDCCH CSS set as defined in clause 10.1.

That is, the first Type1-PDCCH position after the last symbol of the PRACH.

Within the time window above, the UE first blindly searches for a DCI belonging to itself, and then, according to the PDSCH resource information specified in the DCI, tries to receive the PDSCH. This PDSCH carries the content of Message 2 RAR.

### Receiving the DCI

To receive MSG2, the UE first needs to receive the corresponding DCI. The following field is needed:

SIB1 → servingCellConfigCommon → downlinkConfigCommon → initialDownlinkBWP → pdcch-ConfigCommon → ra-SearchSpace

This indicates on which search space and CORESET to search for the DCI corresponding to MSG2.

If it is 0, the search space and CORESET given in the MIB for searching SIB1 are used; if it is not 0, it is a searchSpaceId, and the Search Space with the same searchSpaceId in commonSearchSpaceList (in the same level of the data structure as ra-SearchSpace) is used, which also has a corresponding controlResourceSetId (which can be 0, meaning CORESET 0 in the MIB; if not 0, it corresponds to commonControlResourceSet, which is also in the same level of the data structure as ra-SearchSpace; therefore, there are at most two CORESETs to choose from here (as of R15)).

The approach to searching for the DCI of MSG2 is basically similar to searching for the DCI corresponding to SIB1. Once the search space and CORESET are determined, the blind search can be done.

During blind decoding, the CRC attached to the DCI is scrambled with the RA-RNTI (see 38.212-h50 clause 7.3.2 CRC attachment), so the UE needs to descramble with its own RA-RNTI and then check whether the CRC is correct; if it is, this is the DCI it needs. Note that a matching RA-RNTI only shows that it was sent at this time and frequency-domain position; the received DCI may correspond to a PRACH that used a different $$(u,C_v)$$, which still has to be checked further in MSG2 (RAPID). If MSG2 turns out not to carry the RAPID corresponding to the UE, then this MSG2 is not for this UE either.

Because the RA-RNTI is used here, according to Table 7.3.1-1: DCI formats of the standard 38.212(h40), the DCI format is DCI 1-0 (the case where the CRC is scrambled with the RA-RNTI); the content of this format is shown in Table 3.

**Table 3: DCI Format Field Description  scrambled by RA-RNTI**

| **Field (Item)** | **Bits** | **Reference** |
| --- | --- | --- |
| Frequency domain resource assignment | Variable | Variable with DL BWP N\_RB <br> $$\lceil \log_2 (N_{\text{RB}}^{\text{DL,BWP}} (N_{\text{RB}}^{\text{DL,BWP}} + 1) / 2) \rceil$$ <br> $$N_{\text{RB}}^{\text{DL,BWP}}$$ indicates the size of CORESET 0. <br> If the cell is configured with CORESET 0; otherwise the initial DL BWP size |
| Time domain resource assignment | 4 | Carries the row index of the items in `pdsch_allocationList` in RRC |
| VRB-to-PRB mapping | 1 | According to 38.212 Table 7.3.1.2.2-5 <br> 0 : Non-Interleaved <br> 1 : Interleaved |
| Modulation and coding scheme | 5 | 38.214 - Table 5.1.3.1-1: MCS index table 1 for PDSCH |
| TB Scaling | 2 |  |
| Reserved | 16 | Reserved |

**Explanation of the RIV:** The role of the RIV (Resource Indication Value) is to merge the two numbers, the start and the length of a block of contiguous resources, into one integer, using as few bits as possible.

The core idea is that different lengths allow different choices of starting point: the longer the length, the longer the range of selectable starting points; conversely, the shorter the length, the shorter the range of selectable starting points. So the two fields can be designed as follows: one field corresponds to the length; for example, if the maximum length is L, the field representing the length is ceil(log2(L)).

## Receiving the PDSCH of MSG2

**Determining the frequency-domain position and length**
According to the definition in the paragraph "DCI format 1\_0 with CRC scrambled by RA-RNTI or MsgB-RNTI" in 7.3.1.2.1 of 38.212(h50),
the frequency-domain position of the PDSCH is given by the field Frequency domain resource assignment in DCI 1\_0. The number of bits of this field is

$$
\left\lceil \log_2 \frac{N_{\text{RB}}^{\text{DL,BWP}}\left(N_{\text{RB}}^{\text{DL,BWP}} + 1\right)}{2} \right\rceil
$$

where, if the cell is configured with CORESET 0, $$N_{\text{RB}}^{\text{DL,BWP}}$$ is the number of RBs of CORESET 0
(obtained from controlResourceSetZero in pdcch-ConfigSIB1 in the MIB by looking up 38.213 Table 13-1 $$\sim$$ 13-10, with values 24/48/96);
if the cell is not configured with CORESET 0, it is the number of RBs of the initial DL BWP. In SA initial access, the cell is always configured with CORESET 0.

This field uses RIV (Resource Indication Value) encoding, giving the start $$RB_{\text{start}}$$ and the length $$L_{\text{RBs}}$$ of the VRBs.
According to 38.214 5.1.2.2, when scheduled by DCI 1\_0 in a CSS, the RB numbering starts from the lowest RB of the CORESET in which the DCI was received.
The VRB-to-PRB mapping is indicated by the VRB-to-PRB mapping field in the same DCI.

## Message 4

38.321(h40) §5.3.2.2 HARQ process clause specifies:

if the HARQ process is associated with a transmission indicated with a Temporary C-RNTI and the Contention Resolution is not yet successful; or .....

&nbsp;&nbsp;&nbsp;&nbsp;3> not instruct the physical layer to generate acknowledgement(s) of the data in this TB.

else:

&nbsp;&nbsp;&nbsp;&nbsp;instruct the physical layer to generate acknowledgement(s) of the data in this TB.

So:

1) If the UE only receives the DCI of Message 4 but fails to decode the PDSCH of Message 4 (CRC check error), it does not send a NACK HARQ message back to the base station;

2) If the UE receives the DCI of Message 4 and decodes the PDSCH of Message 4 successfully, but contention resolution fails, i.e. this Message 4 is not for it, it also does not send a NACK HARQ message back to the base station.

3) Only when the DCI of Message 4 has been received, the PDSCH of Message 4 has been decoded successfully, and contention resolution has succeeded (the UE Contention Resolution Identity MAC CE in Message 4)

The summary is shown in Table 4.

**Table 4: HARQ feedback behavior of Msg4 scheduled by TC-RNTI**

| UE reception | Contention resolution | HARQ feedback |
| --- | --- | --- |
| DCI not decoded | — | Not sent |
| DCI decoded, PDSCH decoding failed | Not successful | Not sent (no NACK) |
| PDSCH decoded, Contention Resolution ID does not match | Failed | Not sent |
| PDSCH decoded, Contention Resolution ID matches | Succeeded | ACK |
