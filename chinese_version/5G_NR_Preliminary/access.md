---
layout: default
title: "Access"
back_url: /index.html?lang=zh
---
# Access

## band 和搜索频率的确定

终端 UE 首次开机，首先需要尝试连接到一个无线网络，因此，需要确定在什么频率上尝试接入。根据 3GPP 标准, 38.304(f80)的 5.1.1.2节：

The UE shall scan all RF channels in the NR bands according to its capabilities to find available PLMNs.

终端 UE 应该扫描这个终端支持的所有的频段，来寻找满足标准（例如信号质量,参考 38.304(f80) 5.2.3.2 节）的频点，尝试做时频域同步，接收广播信息，查看是否是自己 SIM 卡支持的可接入的网络，英文原文中的 PLMN ID(Public Land Mobile Network) 是运营商的 ID（全球运营商中没有相同的，即唯一性），放在空口信息的 SIB 中下发给 UE.

**要搜索哪些 band**

根据标准 38.101-1(fm0) 的 5.2 节，规定了工作的频段，截取了一部分如图 1 所示。

![图1：NR operating bands in FR1](/img/5G_NR_Preliminary/band_synch/NR_operating_bands_in_FR1.png)

*图1：NR operating bands in FR1*

UE 根据自己的能力，也就是能支持的频段，在这些频段内来搜索同步信号SSB(Synchronization Signal/PBCH block)。

**搜索哪些频点**
由于每个 band 带宽比较大，如果在所有可能的频点上都来搜索同步信号 SSB，则需要搜索太多频点，3GPP 在每个 band 上有选择性地规定了一些需要搜索的频点，称之为Synchronization raster,并给这些频点的每一个都给出一个数字标号，称之为 GSCN(Global Synchronization Channel Number), 相关的公式在 38.101-1(fm0) Table 5.4.3.1-1 中定义,如图 2 所示，同时为上面规定的工作频段给出了具体的 GSCN 表格，如图 3 所示。

![图2：GSCN parameters for the global frequency raster](/img/5G_NR_Preliminary/band_synch/GSCN_parameters_for_the_global_frequency_raster.png)

*图2：GSCN parameters for the global frequency raster*

![图3：Applicable SS raster entries per operating band](/img/5G_NR_Preliminary/band_synch/Applicable_SS_raster_entries_per_operating_band.png)

*图3：Applicable SS raster entries per operating band*

我们以  0 到 3000MHz(3GHz) 的频段为例，例如 n3 频段， GSCN 的取值从 4517 到 4693， 步长 step size 是 1，那么给定一个 GSCN，首先根据 38.101-1 Table 5.4.3.1-1 中的定义 GSCN = 3N + (M-3)/2, M=1,3,5，也就是 GSCN = 3N + {-1,0,1}. 所以，给定 GSCN 后可以计算出 M 和 N 的值：

N = floor((GSCN+1)/3)

N 确定后：

M = 2\*(GSCN - 3\*N)+3

确定了 M 和 N 后，根据公式

N \* 1200kHz + M \* 50kHz

计算具体的搜索 SSB 的频点。

可以看到，在每 1200kHz(1.2MHz)范围内只搜索三个频点，分别是 +50kHz, +150kHz,+250kHz 的位置上。

对于频段 3000 - 24250MHz 的范围，就是每 1.44MHz 一个 SSB 的频点。

## 搜索同步信号 SSB

确定了一个具体的搜索频率点，UE 需要去搜索同步信号 SSB，搜索到同步信号，才能确定子帧(subframe)边界。

这里给出 SSB 的结构，如图 4 所示，方便后面的理解。

![图4：SSB](/img/5G_NR_Preliminary/SSB/Time-Frequency_Structure_SSB.png)

*图4：SSB*

由于还不知道子帧以及 OFDM 符号的边界和序号，这时的搜索用盲搜，即在所有位置都做尝试，所以，先不转到频域去做搜索，而是先在时域直接去搜索主同步信号 PSS(Primary Synchronization Signal)。一般采用做相关(correlation)计算的方法来找到相关系数最大的位置，这个位置被认为是 PSS 信号的起点。

**要在多长的时间范围内搜索？** 在 38.213(ff0) 协议的 4.1 节中规定：

For initial cell selection, a UE may assume that half frames with SS/PBCH blocks occur with a periodicity of 2 frames.

对于初始接入， UE可以假定 SSB 的周期是两个 frames(帧)。

因为一个 frame 是 10 ms，所以，要收集至少 25 ms，才能保证接收到一个完整的 SSB 发送。如果当前的频段在表格 38.101-1(fu0) Table 5.4.3.3-1: Applicable SS raster entries per operating band 中支持两种子载波宽度，则需要在两种情况下都尝试去盲搜。

### 搜索PSS

SSB 中 PSS 用来做粗略的频偏估计以及时间对齐，因为不需要解码出实际的比特数据，因此只需要在时域做相关系数的计算就可以。

Matlab 的参考代码  [NR Cell Search and MIB and SIB1 Recovery](https://www.mathworks.com/help/5g/ug/nr-cell-search-and-mib-and-sib1-recovery.html) 中使用 PSS 做频偏估计和纠正，以及时间偏差的计算，其过程为：

1) 从 -90kHz 到 90kHz，间隔半个 SSB 子载波宽度，生成一些假设的大频偏， 例如，-90k,-75k,-60k,-45k,-30k,-15k,0k,15k,30k,45k,60k,75k,90k

2) 用上面的大频偏，对接收到的时域信号进行频率搬移

3) 进行下采样，前面收到的时域信号都是过采样的，而为了降低后面搜索的计算量，此时适当地降采样到满足SSB 的子载波宽度的采样率即可( 20RB $$\times$$ 12RE, 所以 FFT size 取 256，则最低采样率为 256 $$\times$$ SCS, 例如 256 $$\times$$ 30k = 7680k 的采样率)。

4) 滑动窗口，与参考信号 PSS 做相关计算。跳回第 2) 步重复下一个大频偏，直到所有大频偏都遍历完毕。

5) 在所有的相关系数中找最大的（当然也要满足一个阈值），这个最大值对应的大频偏就是估计出来的粗频偏。这个最大值对应的位置，就是 PSS 信号的时域开始位置。

6) 用粗频偏对原始信号做粗频偏补偿，然后再降采样。

7) 在做了粗频偏校准的降采样后的数据上，用 PSS/SSS/PBCH 的四个 OFDM Symbol 的 CP，做细频偏估计。

8) 用估计出来的粗频偏和细频偏，对没有做下采样的时域数据做频偏纠正。

9) 在纠正了频偏的没有降采样的数据上，再滑动窗口计算 PSS 的相关系数，找到最大值的点。这时，只需要用已经确定的 $$N_{\text{ID}}^{(2)}$$ 对应的 PSS 做相关计算。

![图5：PSS 搜索与频偏估计、纠正流程](/img/5G_NR_Preliminary/SSB/pss_cfo_sync_flowchart_zh.png){: .fig-70}

*图5：PSS 搜索与频偏估计、纠正流程*

当然，上面的第 9 步，也可以降低计算量：把在降采样信号上找到的 PSS 位置，转换为原始采样率下的位置，然后在纠正了频偏的时域信号（此时没有下采样的）的 PSS 位置附近，做精确地查找。

找到相关系数最大的位置，就可以确定 OFDM Symbol 的边界了。利用 PSS 做频偏粗估计，是在计算相关系数之前预先乘上一个更大的频偏，这样的更大的频偏会做多个，所以，在每个大频偏上都要计算相关系数，然后在所有的里面找最好的相关系数，这个最大的系数对应的大频偏就是粗估计得到的频偏，从而用来做频率同步，即把本地设备的晶振产生的载波频率调整到与基站基本一致。

另外，根据 PSS 的信号生成机制，搜索 PSS 后也就确定了物理小区 ID 的组内 ID号(0,1 或者 2) $$N_{\text{ID}}^{(2)}$$.

为了后续的继续检测或者解码 PBCH, 根据上面已经确定的频偏，对拿到的数据(比如 25ms的数据)做一下频偏补偿。

说明： 频域上在 PSS 的上下两边，分别留有57和56个 RE 作为保护带。因为在搜索 PSS 之前要做滤波，所以，如果有频偏的话，滤波器可能把带内有用的 PSS 信号滤掉。

假如 SSB 的中心频点在 0Hz，但是频偏了 30kHz，那么 PSS 信号就向上挪了 30kHz，而滤波器还是以 0 Hz 为中心来设计的，那么如果没有保护带，则会把 PSS 信号的高频段的一部分过滤掉，那么就损失了有用信号。

![图6：无频偏时，PSS 与滤波器的关系](/img/5G_NR_Preliminary/SSB/pss_filter_no_cfo_zh.png){: .fig-70}

*图6：无频偏时，PSS 与滤波器的关系*

![图7：频偏 +30kHz 时，PSS 与滤波器的关系](/img/5G_NR_Preliminary/SSB/pss_filter_cfo_30khz_zh.png){: .fig-70}

*图7：频偏 +30kHz 时，PSS 与滤波器的关系*

(演示代码在：[python: pss dection](https://github.com/taichiorange/leba_math/blob/main/5G_NR_Preliminary/pss_detection/pss_search.py))

PSS 搜索的数学推导以及可能的误检，请参考  [PSS 检测的数学推导](https://www.wirelesssharenotes.com/chinese_version/5G_NR_Preliminary/pss_detection)  

### 搜索SSS

由于 PSS 已经通过盲搜得到了， OFDM symbol 的边界也确定了，所以，SSS 就不需要盲搜，将 symbol 2(PSS 在 symbol 0)的时域信号转到频域，即转到子载波域。

另外，由于 SSS 信号在频域上是被 PBCH 信号包围在中间的，所以，也不能直接在时域做相关计算，性能不会很好。因为为了做 PBCH/DMRS 的提取和译码，也是最终都要转到子载波域即频域，所以，这里也避免不了要做一次时域到频域的转换。

根据 SSS 信号的结构，可以解析出物理小区 ID 的组号$$N_{\text{ID}}^{(1)}$$,取值范围从 0 到 335. 这里可以不用蛮力去盲搜 336 种可能，具体就不展开细节。

至此，物理小区 ID就被完整地解析出来，这个 ID 在后面的几乎所有的信道解码时都会被用到，一般用在伪随机数的产生上面。

然后，结合 PSS 和 SSS 跨越两个 OFDM symbol 的时间，做精细的频偏估计，用得到的频偏估计对信号做频偏补偿。

由于 SSS 是被 PBCH 包围，因此， SSS 也被用于做信道估计，结合 PBCH 上的 DMRS 信号一起，得到比较好的信道估计，从而对 PBCH 做信道均衡，提高 PBCH 的解码成功率。

### 解码 PBCH

具体的解码流程和过程，这里就不详细解释，这涉及到不少信号处理的东西。这个系列文章重点讲一些流程方面的。

**处理 PBCH 的 DMRS:** PBCH 的 DMRS 也是一个伪随机序列，其取值依赖于 PCI 和 ssb index 的部分比特以及半帧指示(half-frame,即在 10 ms 帧中的前半部分还是后半部分）， PCI 已经在前面搜索 PSS/SSS 时已经确定。这里再次包含 PCI 信息，实际上有点交叉验证的味道，即如果前面确定的 PCI 是错误的，那么这个 DMRS也会出错，进而导致后续都会出错，这样就能让错误的 PCI 不会被使用。另外 PCI 对 4 取模后还用来决定 DMRS 在频域上的偏移量，所以，也被用来交叉保证 PCI 是正确的。

假定 PCI 已经被正确地解析出来，那么，DMRS 也要尝试不同的 ssb index 值和两种不同的半帧指示来解析 DMRS，这里可以用SSB index 不同取值和不同的半帧指示对应的 DMRS 与接收的数据做相关计算，找出相关系数最大的，即是 SSB index(当然可能只是 SSB index 的部分比特，依赖于运行的频率，可能是6个比特中的低3个比特）和半帧指示。

当然，在解码 PBCH payload 成功后，在 PBCH paylaod 中 L1 payload(非 MIB) 里也有 SSB index 和半帧指示，这些都可以做交叉验证。

**译码 PBCH**

就不详细将如何译码 PBCH，假定我们已经译码成功了 PBCH，得到了 PBCH payload.

**确定 SFN(system frame number):**

解码后的 PBCH，从 L1 负载和 MIB 本身，可以解出来当前的 frame number( 10ms per frame)，frame number 的取值范围是从 0 到 1023， 所以一共是 10 个比特，其中低 4比特 ( LSB 4 bits of SFN(System Frame Number)) 是在 PBCH L1 payload 中，而高 6 bits 是在 MIB 中。如图 8 所示，其中前 $$\bar A$$ 个比特是 MIB 数据，后面的是附加的 L1 Payload.

![图8：PBCH](/img/5G_NR_Preliminary/SSB/PBCH_Payload.png)

*图8：PBCH*

之所以这样区分，是因为低 4 比特，代表的是 $$2^4=16$$,一共是 160ms, 也就是在 160ms 内 MIB 内容是一样的，但是在 MIB 之外的几个比特是变化的。这样做的目的是：

对于接收端，由于对  160ms 边界，半帧边界需要及早知道，那么，如果把这些信息都包含在 MIB 中，则需要 CRC 校验成功后将数据交给上层做 ASN 解析，这个需要高层和物理层做交互，影响效率，因为物理层需要及时需要这些 SSB index，半帧位置，160ms 边界; 即使因为 MIB 数据量很小例如24比特，物理层也可以直接按位来解析 MIB，但是从分工的角度看，实现物理层的人需要理解 RRC message 的结构，这对跨层的隔离似乎不是很妥当。

另外，RRC 层不用每 10ms 产生一次 MIB，避免了高层 ( RRC) 层与物理层的频繁交互，因为在架构上， RRC 层可能与 物理层不在一个处理器上，所以，需要降低不必要的数据交互。

所以，在解析 MIB 数据之前，我们现在只是知道这是在第几个 160ms 上，当然，这也暂时用不到。我们现在需要尽快确定 frame 的边界，从而能确定 slot 边界，以便于后面去接收其它广播信息。

**确定半帧 half frame:** 为了确定 10ms frame 的边界，我们首先需要知道是在一帧(10ms) 的前半帧还是后半帧，因为 SSB 在 5ms 内发送，可能在前半帧也可能在后半帧。 在前面已经提到，在 DMRS 和 PBCH  的 L1 payload 中都有半帧指示，所以，至此，我们也可以确定在哪个半帧了。接下来，我们要确定在5ms 内的相对位置。

**最终确定帧边界/slot边界：** SSB 在一个 5ms 内可以发送多次，每个对应不同的 beam 方向，每个 SSB 在时域的什么位置，是用 SSB index 根据 3GPP 的公式计算并确定下来的。这些公式在 38.213(FF0) 的 4.1 Cell search 章节有明确规定，类似于这样的公式来决定这个 SSB 是在哪个 symbol 上（相对于 5ms 的开始位置): $$\{2,8\}+14\dot n$$，这里的n 每取一个值，对应两个 SSB 位置，因此，floor(ssbIndex/2) 是 n. 这只是其中一种情况，还有其它的具体公式，但是，一旦确定了工作频率，子载波带宽，那么公式就唯一确定了。

SSB index($$i_{\text{SSB}}$$) 在的低3比特在解码 PBCH 的 DMRS 时已经确定。然后，在 PBCH 的 L1 payload 中还有三个比特是 SSB index 的高3位。因为最多有 64 个 SSB，6比特就足够了。如果 SSB 数量少于 64，例如 32 个，那么 L1 payload 中就只需要解析出来两个比特即可。

至此，已经确定了 160ms 边界，确定了 frame 边界，确定了 slot 边界，确定了 symbol 边界。目前只是不知道具体的 frame ID( 还缺高6位，这高6位在 MIB 的 payload 中，需要对 MIB 做 ASN 解析才能拿到）。

### 解析 MIB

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

**表1：NR MIB 比特数量**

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

需要注意的是：MIB 本身是 23 比特(如表 1 所示)，但是这个 MIB 是嵌入到 BCCH-BCH-Message 这个 RRC 消息中，开头还有一个比特来表示是 MIB 还是另外一种消息（本文不做探讨，故忽略其名字）， 所以， PBCH 接出来是 23+1+8=32 比特，其中后面 8 比特是 4(LSB SFN)+1(half frame)+3(SSB Index)。

根据 MIB 中的  systemFrameNumber 字段，我们可以拼凑出来完整的当前所在的 System Frame Number(SFN) 。至此，在时间对齐上已经完全确定了。接下来要去接收更多的广播信息，即接收 SIB1(System Information Block Type1)。

## 接收 SIB1

接下来要接收广播信息 SIB1, SIB1 是在 PDSCH 信道传输的，所以，需要先在 PDCCH 信道上搜索到 DCI信息之后，才能接收 PDSCH 上的SIB1 信息。

那么，在哪里去搜索 PDCCH呢？

### 确定搜索 PDCCH DCI 的位置

**CORESET 与搜索空间的对比**
如表 2 所示。 CORESET 定义了时频域资源网格上的一块及其格式，定义这一块的尺寸但是没有定义时间位置，这一块在时间上放到什么位置是由 Search Space 来定义的。

**表2：CORESET 与搜索空间的对比**

|  | **CORESET** | **搜索空间（Search Space）** |
| --- | --- | --- |
| 定义的内容 | 频域 RB 位置；持续时长（1--3 个 OFDM 符号）；CCE/REG 映射方式；是否交织；波束 | 监听周期与偏移；监听的 slot 及起始符号；聚合等级及各等级的候选数；待检测的 DCI 格式；Common 或 UE Dedicated |

**确定后续子载波宽度和 RB 边界:** 由于 SSB 用的子载波宽度是独立于后续信息的子载波宽度的，因此，在 MIB 中subCarrierSpacingCommon 字段告知后续用哪种子载波宽度。

另外，由于 SSB 的 RB 边界，可能与后续的 RB边界不是对齐的，所以，需要告知 SSB 的 RB 的边界距离后续 RB 的边界相差多少个 子载波宽度(这个子载波的宽度定义，有不同的情况，在 38.211-h40 的 7.4.3.1 节 "Time-frequency structure of an SS/PBCH block" 有详细描述)，称之为 $$k_{\text{SSB}}$$， 这个是由 SubcarrierOffset 确定的，在某个情况下，还需要用到 PBCH L1 payload 中的一个比特来最终组合确定$$k_{\text{SSB}}$$.

现在定位到了后续信息所用的 RB 的边界，接下来就是要看要搜索的信息在哪些频带，哪些 OFDM 符号上。

**确定 PDCCH 搜索的范围和位置**

这个信息是在 MIB 中的 pdcch-ConfigSIB1 里面。pdcch-ConfigSIB1 再进一步展开为：

```
PDCCH-ConfigSIB1 ::=                SEQUENCE {
  controlResourceSetZero              ControlResourceSetZero,
  searchSpaceZero                     SearchSpaceZero
}
```

以上两个字段都是各 4 个比特，取值范围是 0 到 15.  在 38.213-h50 的第 13 章一开始，就描述了如何使用这两个字段，实际上就是用这两个字段分别在两张表中查询，这两个字段对应的值就是表中的索引。

对于决定 ControlResourceSetZero， 分几种情况：

1）无  shared spectrum channel access in FR1 and FR2-1：在 38.213-h50 的 table 13-1 到 13-10 选一个 table。

2）有 shared spectrum channel access in FR1： 在 38.213-h50 的 table 13-1A 到 13-4A 选一个 table。

3)  for FR2-2: 用 38.213-h50 的 table 13-10A

对于决定 SearchSpaceZero， 使用38.213-h50 的 Tables 13-11 到 13-15A 的其中一个。

具体使用哪个table ，与以上两个字段没有直接关系，是根据频点，子载波宽度，总带宽等信息确定。

下面这个图 9 摘自 sharetechnote 网站，总结得挺好的：

![图9：Common Search Space/CORSET 0](/img/5G_NR_Preliminary/SIB1/NR_CommonSearchSpace_Type0_PDCCH_05.png)

*图9：Common Search Space/CORSET 0*

**需要注意的是** CORESET Multiplexing pattern  是用高四位即ControlResourceSetZero查表后在对应的那一行里找到的信息; 在选择 table 的时候还有一个 Min BW( 最小带宽）这个选项，这个是与 band 相关的，在协议中每个 bank 支持的带宽是有规定的，例如表格 38.101-1 v17.5 - Table 5.3.5-1 Channel Bandwidths for Each NR band : FR1.

后面举例来解释如何确定 PDCCH 的搜索位置，假如 SSB SCS = 30K, MIB 中确定的后续 SCS 即 PDCCH SCS = 30KHz，加上工作频段等信息，我们确定了使用 38.213 Table 13-4。

假如 pdcch-ConfigSIB1 的高 4 比特，即ControlResourceSetZero 是 0 ， 则我们需要看如图 10 所示表格的第一行，即 Index = 0.

![图10：38.213 Table 13-4](/img/5G_NR_Preliminary/SIB1/corset0_table_38.213-table_13-4.png)

*图10：38.213 Table 13-4*

**确定频域开始位置和RB数量：** 到目前为止，我们只有 SSB 所在的频域位置信息，所以，后面确定的 PDCCH 搜索的频域位置，即 CORESET 0 的频域位置，是以 SSB 所在的频域位置为参考点来确定的，在 38.213 table 13-1 到  table 13-10 表格中 offset 字段规定了相对于 SSB 的频域偏移量 offset，如图 10 表格中的最右一列，单位是 RB.

Offset 的定义在 38.213-h50 的 第13章开始处有规定：

the offset in Tables 13-1 through 13-10A is defined with respect to the SCS of the CORESET for Type0-PDCCH CSS set from the smallest RB index of the CORESET for Type0-PDCCH CSS set to the smallest RB index of the common RB overlapping with the first RB of the corresponding SS/PBCH block. The SCS of the CORESET for Type0-PDCCH CSS set is provided by subCarrierSpacingCommon for FR1 and FR2-1 and same as the SCS of the corresponding SS/PBCH block for FR2-2

上面的规定表明，这个偏移量(Offset)是 SSB 中第一个与 CRB重叠的 RB 与 CORSET 最小的 RB index 之间的差值，也就是 SSB 开始位置与 CORSET 开始位置之间的差值，示意图如 <!-- TODO: 原稿此处 ref 为空，缺少图的引用 -->所示.

频域的开始位置已经确定，接下来需要确定频域中的 RB 数量，这个在图 10 中的表格的 Number of RBs $$N_{\text{RB}}^{\text{CORESET}}$$ 这一列确定，例如是 24 个 RB. 这个 RB 的单位都是按照MIB 中规定的后续子载波宽度来确定的。

**确定时域开始位置和Symbol数量：** 我们来看时域的，即 OFDM symbol 的个数和位置。个数也是在这个图 10 中的表格的 Number of Symbols $$N_{\text{symb}}^{\text{CORESET}}$$ 这一列确定. 但是，在这个表格中没有 OFDM symbol 的开始位置。 开始位置的信息在第二个表格中。在决定第二个表格用哪个具体表格时，需要用到已经决定的第一个表格中的 "SS/PBCH block and CORESET multiplexing pattern" 的这个字段，在加上工作频段，子载波宽度等就能唯一确定第二个表格使用哪个具体的表格。

继续上面的例子，因为是 FR1，且 "SS/PBCH block and CORESET multiplexing pattern" 是 1， 所以可以确定是用表格 38.213 Talbe 13-11，如图 11 所示。

根据 MIB 中的 searchSpaceZero 这 4 个比特的具体值，在这个表格中找到对应的行，就可以确定 symbol 开始的位置（当然，也用来确定在哪些 slot 上搜）。

![图11：38.213 table 13-11](/img/5G_NR_Preliminary/SIB1/searchSpace_table_38.213-table_13-11.png)

*图11：38.213 table 13-11*

**确定 slot:** 根据 38.213 的第 13 章描述， 搜索 Type0-PDCCH 的时间位置，是 根据这个 slot 值来进一步确定的：$$O \cdot 2^\mu + \lfloor i\cdot M \rfloor$$， 其中：

$$i$$ 是对应的 SSB 波束 的索引，即是第几个 SSB, 取值范围从 0 到 $$k_{\text{SSB}}-1$$.

$$O$$（基础偏移量）： $$O$$ 是 Type0-PDCCH 在 20ms 周期内的起始基准偏移量，决定了首个 SSB 波束（$$i=0$$）的 PDCCH 监听从哪个时隙开始。需要注意的是，它的数值单位固定以 15 kHz 子载波间隔（SCS）下的时隙（1ms）为基准（因此在计算公式中需要乘以 $$2^\mu$$ 换算到 CORESET 0 的实际 SCS 对应的时隙）。

$$M$$（步长缩放因子）： $$M$$ 是 SSB 波束索引的递进步长因子，决定了随着波束索引 $$i$$ 的增加，各个波束对应的 PDCCH 监听时隙在时间上如何依次推进与密集排列。

因为 Type0-PDCCH 与 SSB beams 是一一对应或者一对多的对应，所以， Type0-PDCCH 的与 SSB 周期一致，即 20ms ， 2 frames. 所以，接下来要确定是在哪个 20ms 内，即相当于确定是在偶数帧开始的20ms内，还是奇数帧开始的20ms内：

$$
[(O \cdot 2^\mu + \lfloor i\cdot M \rfloor)/N_{\text{slot}}^{\text{frame},\mu}] \operatorname{mod} 2
$$

若上式等于 0， 则表示在偶数帧开始的位置上；若是 1， 则表示在奇数帧开始的位置上。

接下来要确定具体的 slot ，即在偶数帧或者奇数帧上具体在哪些slot 上。第一个 slot 在

$$
n_0= (O \cdot 2^\mu + \lfloor i\cdot M \rfloor) \operatorname{mod} N_{\text{slot}}^{\text{frame},\mu}
$$

需要监测连续的两个 slot, 即 $$n_0$$  和 $$n_0+1$$ 这两个 slot.

**备注:** 这里需要说明一下， Type0-PDCCH CSS(Common Search Space) 是用于接收 SIB1，为了和其它用途的PDCCH CSS 区别而取的名字，例如还有 Type1-PDCCH CSS(用于MSG2/MSG4)，  Type2-PDCCH CSS(Paging). 这个名字Type0-PDCCH CSS(Common Search Space) 也在后面用来决定如何搜索 DCI(例如按照什么样的聚合等级来搜）。

### 盲搜 DCI 

前面我们已经确定了在哪些个 slot 上的哪些个时频域资源上搜索 DCI。因为 搜索DCI是用一种盲搜的方法，且 DCI 有不同的 CCE aggregation level(CCE 聚合等级)，这些等级也都要被尝试一遍。

关于 CCE 的定义以及 CCE 的聚合等级，以及CCE 的排列等详细定义是在 38.211-fa0 的 7.3.2 节 Physical downlink control channel (PDCCH) ，本文不做详细介绍。

38.213-ff0 的 10.1 节有描述 PDCCH 的过程，其中有描述 Type0-PDCCH CSS(Common Search Space)  支持的 CCE 聚合等级，由searchSpaceSIB1指定的Type0-PDCCH CSS(Common Search Space) ,其所支持的 CCE 聚合等级在表格 38.213-ff0 Table 10.1-1 中定义。

对于所有的聚合等级， UE 终端需要盲搜所有可能数量和对应的位置，数量在表格 38.213-ff0 Table 10.1-1的第二列定义。对应位置由 38.213-ff0 10.1 节的公式定义：

$$
L \cdot \left\{ \left( Y_{p, n_{\text{s,f}}^{\mu}} + \left\lfloor \frac{m_{s, n_{\text{CI}}} \cdot N_{\text{CCE}, p}}{L \cdot M_{s, \text{max}}^{(L)}} \right\rfloor + n_{\text{CI}} \right) \bmod \left\lfloor N_{\text{CCE}, p} / L \right\rfloor \right\} + i
$$

这个公式定义了某种给定的聚合等级下需要搜索的 CCE 的索引。其中 $$L$$ 是聚合等级，$$M_{s, \text{max}}^{(L)}$$ 是有多少个候选点去搜索，就是表格 38.213-ff0 Table 10.1-1的第二列。这个公式的思想是把候选点在所有 CCE 上均匀分布。

$$N/L$$  表示按照 $$L$$ 的聚合等级，有多少个这种聚合。

$$(N/L)/M$$  表示 $$M$$ 个候选点的情况下，相邻候选点的距离（多少个聚合 )

$$m=0,1,\cdots,M-1$$  表示候选点的索引

后面的取模运算是保证不超过总的聚合个数  $$\left\lfloor N / L \right\rfloor$$。在 CSS 的情况下，$$Y$$ 和 $$n$$ 都取  0.

### 确定 PDSCH资源和位置

正确解码出来 DCI 1\_0，里面包含着用来接收PDSCH 的信息。

| **Field (Item)** | **Bits** |
| --- | --- |
| Frequency domain resource assignment | Variable |
| Time domain resource assignment | 4 |
| VRB-to-PRB mapping | 1 |
| Modulation and coding scheme | 5 |
| Redundancy Version | 2 |
| System Information Indicator | 1 |
| Reserved | 15 |

其中，FDRA 和 TDRA ( Frequency domain resource assignment, Time domain resource assignment) 分别用来告知频域和时域资源，即从哪个 RB 到 哪个 RB，从哪个 OFDM symbol 到哪个 OFDM symbol.

根据表格 38.214-fg0 Table 5.1.2.1.1-1: Applicable PDSCH time domain resource allocation， 其中第一行是对应的 SI-RNTI，根据 SS/PBCH block and CORESET multiplexing pattern 这一列（信息是从MIB的 coreset 表格中得到，例如表格 38.213 table 13-4 的第二列)，得到 "PDSCH time domain resource allocation to apply" ， 然后确定使用三个表格中的一个： 38.214-fg0 的对应表格 “Table 5.1.2.1.1-2: Default PDSCH time domain resource allocation A for normal CP”,   或者 "Table 5.1.2.1.1-4: Default PDSCH time domain resource allocation B"  或者 “Table 5.1.2.1.1-5: Default PDSCH time domain resource allocation C”, 这是用于确定 TDRA.

需要注意的是，为了解码 PDSCH，需要确定 DMRS 的位置，这个位置信息是放在 MIB 中的字段dmrs-TypeA-Position告知 UE 终端的。

频域的确定，不是用查表的方式，而是用一个数学算法 Resource Indication Value (RIV) 来解析 DCI 1\_0 中的字段 Frequency domain resource assignment。这个数学公式在 38.214-fg0  的 5.1.2.2.2 Downlink resource allocation type 1 节描述的。而DCI 1\_0 里面字段Frequency domain resource assignment的长度，是在 38.212-fd0 的 7.3.1.2.1 Format 1\_0节中定义，里面的参数 $$N_{\text{RB}}^{\text{DL,BWP}}$$ 是 CORESET 0 的 RB 个数，也就是说 SIB1 的 PDSCH 的频域范围，就是 CORESET 0 的频域范围，当然在这个范围内，给 SIB1 PDSCH 分配的频域资源可以少于 CORESET 0 的频域宽度。在 DCI 中确定了频域的开始位置，这个开始位置是相对于 CORESET 0 的 RB 0.

VRB-to-PRB mapping 用于告知在频域是否做交织来对抗频率选择性衰落。

Modulation and coding scheme 用来决定 PDSCH 的 MCS.

Redundancy Version 用来确定 Redundancy 版本。

System Information Indicator 用于表示对应的 PDSCH 是 SIB 1 还是其它 SI.这个用于上层来如何解析 PDSCH 数据，也可以让 UE 不去解析不需要解析的 PDSCH，例如现在正在等待接收 SIB1，如果接收到的 DCI 说后面是 SI，那么 UE 可以不用接收对应的 PDSCH，节省 UE 的能耗。

至此，已经拿到了所有的信息以便接收 SIB1 的PDSCH.

具体如何接收 PDSCH 信道，这个就不展开详细讲了，这个可以开个专题来讲。

## PRACH

### 确定 PRACH 的频域位置和使用多少 RB

至此，上行的频域资源还没有被确定，所以，在 SIB1 的
servingCellConfigCommon →   uplinkConfigCommon →   initialUplinkBWP→      genericParameters 中的  locationAndBandwidth 字段中给出了上行频域位置和带宽，这个称之为 Initial Uplink BWP。当然，还有一个参数 subcarrierSpacing 告知了子载波宽度。

接下来要在这个 Initial Uplink BWP 内， 确定 RACH 的频域位置和带宽。

**确定 PRACH 的频域开始位置：** 在 SIB1 → ServingCellConfigCommon → uplinkConfigCommon → initialUplinkBWP →  rach-ConfigCommon →rach-ConfigGeneric 中有两个字段：msg1-FrequencyStart 和 msg1-FDM。

msg1-FrequencyStart: 用来表示在 initial uplink BWP 中的相对位置，这个是 RACH 的频域开始位置,从这个位置开始，可以有多个位置(称之为RO: RACH Occasion)可以选择来发送 RACH， 具体有多少个RO，这个要看第二个参数 msg1-FDM,这个参数表示在确定的一个时域资源上，有多少个 RO 在频域上频分并行。需要特别注意的是，后面还有在时域上有多个 RO 的情况，所以，后面接着讲的 SSB 与 RO 的对应关系，是包含时域的RO 的，与 SSB 映射时，先遍历同一时刻的 M 个频域 RO，然后再取下一个时域的 RO,再下一个能发 PRACH 的slot，再下一个能发prach 的系统帧。

UE 选择哪个位置（即哪个 RO)来发 PRACH 与 SSB 有关系，找到的最强的 SSB，其对应的 index 是 $$i_{\text{SSB}}$$， 然后根据SIB1 → ServingCellConfigCommonSIB → uplinkConfigCommon → initialUplinkBWP →  rach-ConfigCommon → ssb-perRACH-OccasionAndCB-PreamblesPerSSB 来确定用哪个 RO。

这个字段的前半部分表示ssb-perRACH-Occasion， 即每个 RO 对应几个 SSB，例如 OneEigth，表示一个 RO 对应 1/8 个 SSB，那么也就是说选中了一个 SSB，有 8 个 RO 位置可以选择；若是 eight，则意味这个一个 RO 对应 8 个 SSB，即 8 个 SSB 共用一个 RO 位置。顺便提一下，这个字段的后半部分CB-PreamblesPerSSB，这个部分不是用来决定频域位置的，这个是表示一个 SSB 分配了多少个用于基于竞争（contention-based)接入的RACH 码的个数，在分配的个数内， UE 随机选择一个码来发起 PRACH.

**确定 PRACH 单个 RO 的频域带宽：**
确定了频域开始的位置，那么接下来要问的就是，频域占多大的带宽？这个需要确定 PRACH 的格式，有长格式，短格式，以及其它不同的 format。SIB1 中有一个字段 ServingCellConfigCommon→UplinkConfigCommon→initialUplinkBWP→ rach-ConfigCommon→RACH-ConfigGeneric→prach-ConfigurationIndex， 用这个字段，根据频段是FR1, 是TDD or 还是FDD ，选择一个表格： 38.211(h40) Table 6.3.3.2-2 或者 Table 6.3.3.2-3。表格选定后，用前面的字段prach-ConfigurationIndex作为 index，在表格中找到对应的一行。当然，这里的 TDD or FDD 的确定，是用 SIB1 中的 downlinkConfigCommon → frequencyInfoDL → frequencyBandList[] →freqBandIndicatorNR 这个字段告知的当前的频段，根据频段，到38.101-1(fm0) 的 5.2 节，表格 table 5.2-1 中根据 band 号来确定是 FDD 还是 TDD.

接下来我们看看表格 38.211(h40) Table 6.3.3.2-2 中的具体内容，截取了这个表格的一部分，如图 12  所示。现在我们的目标是要去寻找 PRACH 在频域占的带宽。这个表格能告知我们 PRACH 使用的 Preamble format，不同 format 的 带宽是不一样的，这个在 38.211(fa0) Table 6.3.3.1-1 和 Table 6.3.3.1-2 中规定的，如图 13 所示。

![图12：PRACH:Random access configurations](/img/5G_NR_Preliminary/PRACH/38.211_Table_6.3.3.2-2.png)

*图12：PRACH:Random access configurations*

根据 Format 的不同，计算 PRACH 频域的带宽稍微有点区别：

a) 对于 Format 0/1/2/3，只需要知道是哪个 Format 即可根据表格中的两项直接算出来：$$L_{\text{RA}} \times \Delta f^{\text{RA}}$$，其中， $$L_{\text{RA}}$$ 表示多少个 PRACH 子载波，$$\Delta f^{\text{RA}}$$ 是 PRACH 子载波宽度，注意，这个不是前面查到的 Initial Uplink BWP 中的子载波宽度 subcarrierSpacing， PRACh 的子载波宽度是独立定义的.

b) 对于 Format A/B/C, 计算公式也还是 $$L_{\text{RA}} \times \Delta f^{\text{RA}}$$，但是其中的 $$\Delta f^{\text{RA}} = 15 \cdot 2^{\mu}$$，这里面的 $$\mu$$ 是由 SIB1 中的 msg1-SubcarrierSpacing 字段给出来的，也就是直接给出了 PRACH 的子载波宽度，而 Format 0/1/2/3 中是协议中规定死的。在 SIB1→ServingCellConfigCommon→uplinkConfigCommon→initialUplinkBWP→rach-ConfigCommon→msg1-SubcarrierSpacing 中定义的，注意的是，这个字段是， 在 Release 16 上，  "-- Cond L139"，也即 PRACH 的 $$L_{\text{RA}}=139$$ 时 这个字段才在 SIB1 中出现。

备注: 这里定义的 PRACH 子载波个数，是用 PRACH 的子载波宽度来定义的。而上行 BWP 的子载波宽度是在 SIB1 的 servingCellConfigCommon →   uplinkConfigCommon →   initialUplinkBWP→      genericParameters→subcarrierSpacing 定义的。为了对齐上下 BWP 的 子载波宽度，实际上 PRACH 需要的带宽如果不是整数倍的 上行BWP 子载波宽度，则需要向上取整，这个取整之后的数值在表格 38.211(fa0) Table 6.3.3.2-1 的 $$N_{\text{RB}}^{\text{RA}}$$ 中定义的，实际上，基本上是用如下公式计算出来的：

$$
N_{\mathrm{\text{RB}}}^{\text{RA}} = \left\lceil \frac{L_{\text{RA}} \cdot \Delta f^{\text{RA}}}{12 \cdot \Delta f} \right\rceil
$$

其中的 12 表示一个 RB 中子载波数量，这个是常数。

当然，协议可能为了在 PRACH 频域带宽和其他 uplink 频域做更大的隔离，可能这个 $$N_{\mathrm{\text{RB}}}^{\text{RA}}$$ 不同于上面公式的结果，因为协议是在表中直接给出，所以，实际上可以比较任意地指定 PRACH 的频谱宽度（包括 PRACH 实际用的和留出的保护间隔等）。

**确定 PRACH 所有 RO 的总频域带宽：**

SIB1 → ServingCellConfigCommon → uplinkConfigCommon → initialUplinkBWP →  rach-ConfigCommon →rach-ConfigGeneric→ msg1-FDM  表示频域上总的 RO个数，所以：$$N_{\text{msg1-FDM}} \times N^{\text{RA}}_{\text{RB}}$$ 就是所有 RO 的总频域带宽。

### 确定 PRACH 在时域上的长度和位置

**单个PRACH 的时长:** 根据 format 来确定，不同的 format 有不同的时长，这个时长的定义，是根据 38.211(fa0) Table 6.3.3.1-1 和  Table 6.3.3.1-2 确定的，如图 13 所示。

首先是定义一个基本的 PRACH 序列(Sequence)，这个时长记为 $$T_{\text{SEQ}}$$，根据信号处理的基本原理，这个时长对应的就是 PRACH 的子载波宽度的倒数，即 PRACH 子载波宽度，例如 15KHz， 对应的一个周期的长度：

$$
T_{\text{SEQ}} = \frac{1}{\Delta f^{\text{RA}}}
$$

![图13：PRACH preamble formats](/img/5G_NR_Preliminary/PRACH/38.211-Table-6.3.3.1-1_and_-2.png)

*图13：PRACH preamble formats*

一次 PRACH 是由一个或多个 $$T_{\text{SEQ}}$$ 长的序列组成的，如图 14 所示(此图来自www.sharetechnote.com网站)。图中的每个蓝色矩形框是一个 $$T_{\text{SEQ}}$$ 长的序列。至于由多少个这样的长序列构成一个完成 PRACH，则由$$N_u$$ 这个信息告知，$$N_u$$在如图 13 的表格中给出。 例如 Format 2这个格式, $$N_u = 4\cdot 24576 \kappa$$， 则表示由4个序列构成，后面的 $$24576\kappa$$ 刚好是一个基本的 PRACH 序列(Sequence):

$$
24576\kappa = \frac{1}{1.25\text{kHz}} \times 15\text{kHz}\times 2048 \kappa
$$

其中， 根据协议, $$\kappa = 64$$, 则 $$\Delta f_{\text{max}}\cdot N_{\text f} = 480\text{k}\cdot 4096 =15\text{k} * 2048\kappa$$, 这个就标准用的最大采样率，上式子就是以这个采样率表示的时间跨度。

其他 Format 也都是相同的方法来分析理解。

图中红色矩形框，是循环前缀 (CP)，这个长度也是在 Format 表格中给出，是 $$N_{\text{CP}}^{\text{RA}}$$.

图中绿色的矩形框，是保护间隔(GP)，这个保护间隔的时长，不是在协议中直接规定的，而是根据别的参数推导计算出来的。

![图14：Preamble 格式，摘自www.sharetechnote.com](/img/5G_NR_Preliminary/PRACH/NR_RACH_PreambleFormat_All_01.png)

*图14：Preamble 格式，摘自www.sharetechnote.com*

**确定时域中的开始位置：**

1) 确定在哪个或者哪些帧内有 PRACH，即在哪些 10ms 内有 PRACH. 表格38.211(h40) 6.3.3.2-2/3/4 中的列 $$n_{\text f}\operatorname{mod} x = y$$ 给出了两个值， x 和 y，  x 表示周期的长度，单位是 system frame(10ms)，比如 x = 16， 则表示 周期是 160ms，即 prach 可以发送的机会每 160ms 重复一次。而数值 y 表示在这个周期内，偏移多少 system frame 的地方是可以发送 prach 的。例如 x=16, y =1， 则每 160ms 为周期重复 prach 的发送窗口，在每个 160ms 中的第二个 10ms 上有发送 prach 的机会。 稍微需要说明的是，部分行给出两个
y 值，表示一个周期内有两次机会。

2) 确定在帧(10ms)内的偏移量

2a) 对于 FR1: 根据表格 38.322(h40) Table 6.3.3.2-2 和 Table 6.3.3.2-3的列“Subframe number”,  确定在帧(10ms)内哪个子帧(subframe, 1ms) 上，取值范围是 0 到 9，注意的是，可能有多个值，那么则意味着一个 10ms 内有多个子帧位置可以发送 PRACH.例如 row 25, Subframe number 的取值有0,2,4,6,8， 即在偶数子帧上都可以发送 PRACH.

2b) 对于 FR2: 根据表格38.211(h40) Table 6.3.3.2-4 的列 "Slot number" 来确定在帧(10ms)内哪个 slot 上，取值范围可达 39. 根据  38.211(h40) 6.3.3.2 节的描述：

For the purpose of slot numbering in the tables, the following subcarrier spacing shall be assumed:

- 15 kHz for FR1

- 60 kHz for FR2.

这个 "slot number" 是按照上面规定的 SCS 来确定时域时间的。

3) 接下来要确定在一个上面确定的 子帧subframe(对于 FR1) 或者 15kHz or 60k Hz 的 slot(对于 FR2) 上, ，确定 PRACH slot(PRACH 子载波宽度对应的 slot 时长)的位置。

3a) 对于 FR1: 根据表格 38.211(h40) Table 6.3.3.2-2 和 Table 6.3.3.2-3的列 "Number of PRACH slots within a subframe"，因为 RACH format 0/1/2/3 是长格式，是会跨多个 subframe 的，因此，"Number of PRACH slots within a subframe"这个字段无效。对于短格式例如 A1 等，这个字段取值 1 或者 2， 如果是 1， 则表示在一个 subframe 中按照 prach scs 确定的 slot 中的最后一个。如果字段"Number of PRACH slots within a subframe"是 2， 则表示两个 prach scs 对应的 slot 都是可以发送prach 的 slot.

3b) 对于 FR2: 根据表格38.211(h40) Table 6.3.3.2-4的列 "Number of PRACH slots within a 60 kHz slot" 表示在确定的一个 60khz 对应的 slot 中，有多少个 prach 子载波宽度对应的 prach slot， 取值也是 1 或者 2， 如果是 1， 则表示在一个 60khz 对应的 slot 中按照 prach scs 确定的 slot 中的最后一个。如果是 2， 则表示两个 prach scs 对应的 slot 都是可以发送prach 的 slot.

**一次 prach 的总时长:** 由于长格式是跨 slot 或者子帧的，一次 prach 的总时长就是前面提到的 "**单个 PRACH 的时长**".

对于短格式，在一个 slot( 注意这个不是指 PRACH SCS 对应的 slot 时长）或者子帧内可以有多个 prach 发送的位置和时机。因此，需要按照 Symbol 数来规定一个 prach 的总时长，表格38.211(h40) Table 6.3.3.2-2/3/4 中的字段 , "$$N_{\text{dur}}^{\text{RA}}$$PRACH duration" 规定了占用的总时长，其单位是 prach scs 对应的 symbol 数量，再结合同样表格中的 "Staring Symbol" 就可以知道这些 symbol 的时长，再根据 38.211(h42) 的表格Table 6.3.3.1-2 规定的一个  PRACH 的时长（包括循环前缀 CP)，可以计算出 Guard Gap 的时长。

因为在一个 slot( 注意这个不是指 PRACH SCS 对应的 slot 时长）或者子帧内可以有多个 prach 发送的位置和时机, 除了上面讨论的总时长，则还有一个参数来规定有多少个位置: "$$N_{\text t}^{\text{RA,slot}}$$ number of time-domain PRACH occasions within a PRACH slot".

因此，在一个 slot或者子帧内，可发送 PRACH 位置的总共时长就是 $$N_{\text{dur}}^{\text{RA}} \times N_{\text t}^{\text{RA,slot}}$$ 个 prach scs 对应的 symbol 数。

### 确定 PRACH 序列的具体数值

在确定的 Rach Occasion 上，最多有 64 个不同的 PRACH preamble 序列可以使用(在 38.211 h40 6.3.3.1 节定义：There are 64 preambles defined in each time-frequency PRACH occasion）。具体有多少个可用，是用 SIB1 → ServingCellConfigCommon → uplinkConfigCommon → initialUplinkBWP →  rach-ConfigCommon → totalNumberOfRA-Preambles  来确定的，取值范围是 1 到 63, 如果可用的是64个，那么这个字段就不用出现，即缺省是 64.

这些可用的 prach 序列，会均匀分配给对应的 SSB，例如， 4 SSB 对应一个 occasion，那么总的可用的序列，会均匀分配给4个 SSB，即 UE 检测到哪个 index 的 SSB，就只能使用对应的prach 序列.

为了生成要发送的序列，需要知道一些参数。根据 38.211(h40) 6.3.3.1 Sequence generation 一节的公式，我们需要确定参数 root($$u$$) 和 cyclic shift($$C_{\text v})$$。

**确定 root $$u$$ 和 $$C_v$$ :**

在 SIB 1 中有个参数如下，

SIB1 → ServingCellConfigCommon → uplinkConfigCommon → initialUplinkBWP →  rach-ConfigCommon → prach-RootSequenceIndex.

根据这个prach-RootSequenceIndex值，到表格  38.211(h40) Talbe 6.3.3.1-3/4/4A/4B 中找到对应的 $$u$$ 值，稍微需要注意的是，表格中的 $$i$$ 就是 prach-RootSequenceIndex.

这个决定了参数 $$u$$，确定了一个 $$u$$ 之后，根据 38.211(h40) 6.3.3.1 节定义的公式，计算  $$C_v$$，也可以知道有多少个 $$C_v$$，如果这个 $$u$$ 对应的 $$C_v$$ 数量不足够来缠上上一节提到的可用 PRACH preamble 数量的话，则需要寻找下一个 $$u$$.

寻找下一个 $$u$$ 不是直接在 $$u$$ 上直接加一而得到下一个 $$u$$，而是把prach-RootSequenceIndex加一，即在表格中按照顺序直接找下一个 $$u$$，这个新的 $$u$$ 与前面确定的 $$u$$在数值上不是“相差1” 的关系。

$$C_v$$ 如何确定的相关数学公式，这里就不展开讲了。

### 生成 PRACH 信号

根据前面确定的所有参数，按照 38.211(h40) 6.3.3.1 节的公式可以生成 PRACH 的单个序列，这个是在频域的。

然后，再根据 38.211(h40) 5.3.2 节的公式，生成时域的 PRACH 信号。这个时域的生成公式稍微有点复杂，这里就不展开讲了。

### PRACH 隐含携带的其它信息

大 Message 3 还是小 Message 3: 一个  SSB 对应的 多个preamble如果被分成 A 和 B 两组，则A组表示小 Message 3，B 组表示大 Message 3. UE 用这个分组来提前告知基站，为后续的 message 3 是分配多一点的资源还是少一点的资源。SIB1 中的 RACH-ConfigCommon 有三个参数与之相关，就不详细解释了，只是列在这里供参考：ra-Msg3SizeGroupA, messagePowerOffsetGroupB, numberOfRA-PreamblesGroupA.

## 基站检测 PRACH

基站在所有可能 prach 发起的位置，做盲检测，一般用相关运算来寻找。找到后，可以确定如下一些参数：

RAPID (Random Access Preamble ID): 由检测到的 $$(u,C_v)$$ 计算得到，实际上就是在一个 RO 上的第几个 preamble，取值范围 [0,63]. 这个在后续的 MSG2 RAR 中回传给 UE，供 UE 检查是否是对应自己发的 Preamble.

RA-RNTI：用RO(RACH Occasion)所在的第一个符号位置，slot 位置，频域位置，根据 38.321(h40) 5.1.3 节规定的公式计算出来。

SSB Index: 根据 RO 位置和 哪个 preamble ，可以确定 SSB 的 index，这个用来给后续下行信号做 beam forming.

Power: 接收到的能量，后续用来计算 TPC(Transmit Power Control)，后面在 MSG2 中告知 UE 要增大或者降低发射功率.

Round-trip delay: 用来计算出 Timing Advance，告知 UE 要提早多少来发射信号出来，以便信号在到达基站时是对齐 slot 边界的。

## 基站发送 MSG 2

这里的发送流程可以直接参考下一节的接收流程。

## UE 接收 Message 2

UE 发送完 PRACH 之后，就准备接收 Messge 2. Message 2 一般称之为 RAR ( Random Access Reponse). 发送的时机在 PRACH 发送结束后的一段时间内，在这段时间内由基站决定在具体的什么时间上发送。这个称之为发送的时间窗口(Window)，这个在如下参数中决定了窗口的长度：

SIB1 → servingCellConfigCommon → uplinkConfigCommon
→ initialUplinkBWP → rach-ConfigCommon
→ rach-ConfigGeneric → ra-ResponseWindow

窗口的开始时间点，在 38.213(h50) 8.2 节有描述：

The window starts at the first symbol of the earliest CORESET the UE is configured to receive PDCCH for Type1-PDCCH CSS set, as defined in clause 10.1, that is at least one symbol, after the last symbol of the PRACH occasion corresponding to the PRACH transmission, where the symbol duration corresponds to the SCS for Type1-PDCCH CSS set as defined in clause 10.1.

也就是在 PRACH 最后一个 symbol 之后的第一个 Type1-PDCCH 位置.

UE 在上面的时间窗口中，先盲搜属于自己的 DCI，然后再根据 DCI 中指定的 PDSCH 资源信息尝试取接收 PDSCH，这个 PDSCH 中承载的就是 Message 2 RAR 的内容.

### 接收 DCI

为了接收MSG2，UE 需要先收到对应的 DCI.  需要用到这个字段：

SIB1 → servingCellConfigCommon → downlinkConfigCommon → initialDownlinkBWP → pdcch-ConfigCommon → ra-SearchSpace

这个表示在哪个 search space 和 CORESET 上搜索 MSG2 对应的 DCI.

如果是 0，用 MIB 中给出的用于搜索 SIB1 的 search space 和 CORESET；如果不是 0， 则是一个 searchSpaceId 号，用commonSearchSpaceList(与ra-SearchSpace在同一个级别的数据结构中)相同的 searchSpaceId 的 Search Space，其中也有对应的controlResourceSetId(可以是0，则表示 MIB 中的 CORESET 0，如果不是0，对应commonControlResourceSet,这个也是与ra-SearchSpace在同一个级别的数据结构中，因此，到此最多只有两个 CORESET 可选(截至 R15))。

为 MSG2 搜索 DCI 的思路基本上与搜索 SIB1 对应的 DCI 是类似的。确定好了 search space 和 CORESET，就可以去盲搜了。

在盲搜译码时， DCI附带的CRC数据是用 RA-RNTI 加扰的(参考 38.212-h50 7.3.2 CRC attachment)，所以，UE 需要用自己的 RA-RNTI去解扰，然后再核对 CRC 校验是否正确，如果正确，就是自己需要的 DCI,需要注意的是，这里只是 RA-RNTI 对上了，只是表明是在这个时间和频域位置上发的，但也有可能接收到的这个 DCI，对应的 PRACH 是用了不同的 $$(u,C_v)$$，这个还需要在 MSG2 中进一步核对(RAPID)，如果 MSG2 中发现不是对应自己的 RAPID，则这个 MSG2 也不是给这个 UE 的.

这里因为是使用的 RA-RNTI，所以根据协议38.212(h40) Table 7.3.1-1: DCI formats ，此时DCI的格式是 DCI 1-0(用 RA-RNTI 加扰 CRC 的情况)，这个格式中的内容如表格 3 所示.

**表3：DCI Format Field Description  scrambled by RA-RNTI**

| **Field (Item)** | **Bits** | **Reference** |
| --- | --- | --- |
| Frequency domain resource assignment | Variable | Variable with DL BWP N\_RB <br> $$\lceil \log_2 (N_{\text{RB}}^{\text{DL,BWP}} (N_{\text{RB}}^{\text{DL,BWP}} + 1) / 2) \rceil$$ <br> $$N_{\text{RB}}^{\text{DL,BWP}}$$ indicates the size of CORESET 0. <br> 若小区配置了 CORESET 0；否则为初始 DL BWP 大小 |
| Time domain resource assignment | 4 | Carries the row index of the items in `pdsch_allocationList` in RRC |
| VRB-to-PRB mapping | 1 | According to 38.212 Table 7.3.1.2.2-5 <br> 0 : Non-Interleaved <br> 1 : Interleaved |
| Modulation and coding scheme | 5 | 38.214 - Table 5.1.3.1-1: MCS index table 1 for PDSCH |
| TB Scaling | 2 |  |
| Reserved | 16 | Reserved |

**RIV的解释：** RIV（Resource Indication Value）的作用，是把一段连续资源的起点和长度这两个数合并成一个整数，并且用尽可能少的比特。

其核心思想是：长度不同，起点的可选就不同；长度越长，那么可选的起点就越长，反之，长度越短，则可选的起点就越短，所以，可以这样设计两个字段，一个是长度对应的字段，例如最大长度为 L, 那么表示长度的字段就是  ceil(log2(L)).

## 接收 MSG2 的 PDSCH

**确定频域位置和长度**
根据 38.212(h50) 7.3.1.2.1 中 “DCI format 1\_0 with CRC scrambled by RA-RNTI or MsgB-RNTI” 一段的定义，
PDSCH 的频域位置由 DCI 1\_0 中的 Frequency domain resource assignment 字段给出。该字段的比特数为

$$
\left\lceil \log_2 \frac{N_{\text{RB}}^{\text{DL,BWP}}\left(N_{\text{RB}}^{\text{DL,BWP}} + 1\right)}{2} \right\rceil
$$

其中，若小区配置了 CORESET 0，$$N_{\text{RB}}^{\text{DL,BWP}}$$ 为 CORESET 0 的 RB 数
（由 MIB 中 pdcch-ConfigSIB1 的 controlResourceSetZero 查 38.213 Table 13-1 $$\sim$$ 13-10 得到，取值 24/48/96）；
若小区未配置 CORESET 0，则为初始 DL BWP 的 RB 数。SA 初始接入时小区一定配置了 CORESET 0。

该字段采用 RIV（Resource Indication Value）编码，给出 VRB 的起点 $$RB_{\text{start}}$$ 和长度 $$L_{\text{RBs}}$$。
根据 38.214 5.1.2.2，由 CSS 中的 DCI 1\_0 调度时，RB 编号从收到该 DCI 的 CORESET 的最低 RB 开始。
VRB 到 PRB 的映射方式由同一 DCI 中的 VRB-to-PRB mapping 字段指示。

## Message 4

38.321(h40) §5.3.2.2 HARQ process 节规定：

if the HARQ process is associated with a transmission indicated with a Temporary C-RNTI and the Contention Resolution is not yet successful; or .....

&nbsp;&nbsp;&nbsp;&nbsp;3> not instruct the physical layer to generate acknowledgement(s) of the data in this TB.

else:

&nbsp;&nbsp;&nbsp;&nbsp;instruct the physical layer to generate acknowledgement(s) of the data in this TB.

所以:

1) UE 如果只是收到 Message 4 的 DCI，但是没有解码成功 Message 4 的 PDSCH( CRC 校验错误）,那么不回传 NACK HARQ 消息给基站；

2) UE 如果收到 Message 4 的 DCI，也解码成功了 MEssage 4 的 PDSCH，但是，竞争接入失败，即这个 Message 4 不是给自己的，那么也不回传 NACK HARQ 消息给基站。

3) 只有收到了 Message 4 的 DCI，也解码成功了 Message 4 的 PDSCH，并且竞争接入成功(Message 4 中的 UE Contention Resolution Identity MAC CE)

总结出来如表格 4所示。

**表4：TC-RNTI 调度的 Msg4 的 HARQ 反馈行为**

| UE 接收情况 | 竞争解决 | HARQ 反馈 |
| --- | --- | --- |
| DCI 未解出 | — | 不发送 |
| DCI 解出，PDSCH 解码失败 | 未成功 | 不发送（无 NACK） |
| PDSCH 解出，Contention Resolution ID 不匹配 | 失败 | 不发送 |
| PDSCH 解出，Contention Resolution ID 匹配 | 成功 | ACK |
