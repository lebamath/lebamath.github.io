---
layout: default
title: "PSS 搜索与检测"
back_url: /index.html?lang=zh
---
# PSS 搜索与检测

(演示代码在：[python: pss dection](https://github.com/taichiorange/leba_math/blob/main/5G_NR_Preliminary/pss_detection/pss_search.py))

## 搜索PSS基本流程

这里给出 SSB 的结构，如图 1 所示，方便后面的理解。

![图1：SSB](/img/5G_NR_Preliminary/SSB/Time-Frequency_Structure_SSB.png)

*图1：SSB*

SSB 中 PSS 用来做粗略的频偏估计以及时间对齐，因为不需要解码出实际的比特数据，因此只需要在时域做相关系数的计算就可以。

[MathWorks 5G Toolbox: NR Cell Search and MIB and SIB1 Recovery](https://www.mathworks.com/help/5g/ug/nr-cell-search-and-mib-and-sib1-recovery.html) 中使用 PSS 做频偏估计和纠正，以及时间偏差的计算，其过程为：

1) 从 -90kHz 到 90kHz，间隔半个 SSB 子载波宽度，生成一些假设的大频偏， 例如，-90k,-75k,-60k,-45k,-30k,-15k,0k,15k,30k,45k,60k,75k,90k

2) 用上面的大频偏，对接收到的时域信号进行频率搬移

3) 进行下采样，前面收到的时域信号都是过采样的，而为了降低后面搜索的计算量，此时适当地降采样到满足SSB 的子载波宽度的采样率即可( 20RB $$\times$$ 12RE, 所以 FFT size 取 256，则最低采样率为 256 $$\times$$ SCS, 例如 256 $$\times$$ 30k = 7680k 的采样率)。

4) 滑动窗口，与参考信号 PSS 做相关计算。跳回第 2) 步重复下一个大频偏，直到所有大频偏都遍历完毕。

5) 在所有的相关系数中找最大的（当然也要满足一个阈值），这个最大值对应的大频偏就是估计出来的粗频偏。这个最大值对应的位置，就是 PSS 信号的时域开始位置。

6) 用粗频偏对原始信号做粗频偏补偿，然后再降采样。

7) 在做了粗频偏校准的降采样后的数据上，用 PSS/SSS/PBCH 的四个 OFDM Symbol 的 CP，做细频偏估计。

8) 用估计出来的粗频偏和细频偏，对没有做下采样的时域数据做频偏纠正。

9) 在纠正了频偏的没有降采样的数据上，再滑动窗口计算 PSS 的相关系数，找到最大值的点。这时，只需要用已经确定的 $$N_{\text{ID}}^{(2)}$$ 对应的 PSS 做相关计算。

![图2：PSS 搜索与频偏估计、纠正流程](/img/5G_NR_Preliminary/SSB/pss_cfo_sync_flowchart_zh.png){: .fig-70}

*图2：PSS 搜索与频偏估计、纠正流程*

当然，上面的第 9 步，也可以降低计算量：把在降采样信号上找到的 PSS 位置，转换为原始采样率下的位置，然后在纠正了频偏的时域信号（此时没有下采样的）的 PSS 位置附近，做精确地查找。

找到相关系数最大的位置，就可以确定 OFDM Symbol 的边界了。利用 PSS 做频偏粗估计，是在计算相关系数之前预先乘上一个更大的频偏，这样的更大的频偏会做多个，所以，在每个大频偏上都要计算相关系数，然后在所有的里面找最好的相关系数，这个最大的系数对应的大频偏就是粗估计得到的频偏，从而用来做频率同步，即把本地设备的晶振产生的载波频率调整到与基站基本一致。

另外，根据 PSS 的信号生成机制，搜索 PSS 后也就确定了物理小区 ID 的组内 ID号(0,1 或者 2) $$N_{\text{ID}}^{(2)}$$.

为了后续的继续检测或者解码 PBCH, 根据上面已经确定的频偏，对拿到的数据(比如 25ms的数据)做一下频偏补偿。

说明： 频域上在 PSS 的上下两边，分别留有57和56个 RE 作为保护带。因为在搜索 PSS 之前要做滤波，所以，如果有频偏的话，滤波器可能把带内有用的 PSS 信号滤掉。

假如 SSB 的中心频点在 0Hz，但是频偏了 30kHz，那么 PSS 信号就向上挪了 30kHz，而滤波器还是以 0 Hz 为中心来设计的，那么如果没有保护带，则会把 PSS 信号的高频段的一部分过滤掉，那么就损失了有用信号。

![图3：无频偏时，PSS 与滤波器的关系](/img/5G_NR_Preliminary/SSB/pss_filter_no_cfo_zh.png){: .fig-70}

*图3：无频偏时，PSS 与滤波器的关系*

![图4：频偏 +30kHz 时，PSS 与滤波器的关系](/img/5G_NR_Preliminary/SSB/pss_filter_cfo_30khz_zh.png){: .fig-70}

*图4：频偏 +30kHz 时，PSS 与滤波器的关系*

## PSS 检测的数学推导

设长度为 127 的 PSS 频域信号为 $$s_i, i=0,1,\cdots,126$$。PSS 所在的 OFDM 符号，用的是 256 个点的采样，采样率用 $$N$$ 表示，$$N = 256 f_{\text{SCS}}$$，则 PSS 所在的这个 OFDM 符号的时域信号为(暂时先不考虑循环前缀)：

$$
\begin{aligned}
p(n) = \frac{1}{\sqrt{256}} \Big ( & s_0 e^{j 2\pi \times 0\times f_{\text{SCS}} \frac{n}{N}} + s_1 e^{j 2\pi \times 1\times f_{\text{SCS}} \frac{n}{N}} \\
& + \cdots + s_{126} e^{j 2\pi \times 126\times f_{\text{SCS}} \frac{n}{N}} \Big ), \ n=0,1,\cdots, 255.
\end{aligned}
\tag{1}
$$

因为 $$n=0,1,\cdots, 255$$，所以，上面的公式用向量的方式来表示就是：

$$
\mathbf p = s_0 \mathbf W_0 + s_1 \mathbf W_1 + \cdots + s_{126} \mathbf W_{126}
\tag{2}
$$

其中 $$\mathbf p$$ 和 $$\mathbf W_k$$ 都是向量：

$$
\mathbf p=
\begin{bmatrix}
p(0) \\
p(1) \\
\vdots \\
p(n) \\
\vdots \\
p(255)
\end{bmatrix}
\ \
\mathbf W_k= \frac{1}{\sqrt{256}}
\begin{bmatrix}
e^{j 2\pi k\times f_{\text{SCS}} \frac{0}{N}} \\
e^{j 2\pi k\times f_{\text{SCS}} \frac{1}{N}} \\
\vdots \\
e^{j 2\pi k\times f_{\text{SCS}} \frac{n}{N}} \\
\vdots \\
e^{j 2\pi k\times f_{\text{SCS}} \frac{255}{N}}
\end{bmatrix}
$$

由于 $$N = 256 f_{\text{SCS}}$$，$$\mathbf W_k$$ 的第 $$n$$ 个元素就是 $$\frac{1}{\sqrt{256}} e^{j 2\pi kn/256}$$，其中 $$\frac{1}{\sqrt{256}}$$ 是归一化系数。归一化之后的 $$\mathbf W_k$$ 是标准正交的，即 $$\mathbf W_k^{\text H} \mathbf W_k = 1$$，而当 $$k \neq m$$ ($$k, m$$ 相差不是 256 的整数倍) 时，$$\mathbf W_k^{\text H} \mathbf W_m = 0$$。

假设接收到的 PSS 信号，有一个子载波宽度的频率偏移，$$\Delta f = f_{\text{SCS}}$$，则接收到的信号就变成：

$$
\mathbf p_{\text r} = s_0 \mathbf W_1 + s_1 \mathbf W_2 + \cdots + s_{125} \mathbf W_{126}+ s_{126} \mathbf W_{127}
\tag{3}
$$

如果在 PSS 的 OFDM symbol 对齐的位置做相关运算，则：

$$
\begin{aligned}
\mathbf p_{\text r}^{\text H} \mathbf p &= \left (s_0 \mathbf W_1^{\text H} + s_1 \mathbf W_2^{\text H} + \cdots + s_{125} \mathbf W_{126}^{\text H}+ s_{126} \mathbf W_{127}^{\text H} \right ) \\
&\quad \times (s_0 \mathbf W_0 + s_1 \mathbf W_1 + \cdots + s_{126} \mathbf W_{126}) \\
&= s_0 s_1 + s_1 s_2 + \cdots + s_{125} s_{126}
\end{aligned}
$$

这个相关幅度会比较小。

如果对接收的信号先用一个大的假设的频偏做一个校正，则容易对齐，假设我们做的频率搬移就是 $$-\Delta f$$。定义频率搬移向量 $$\mathbf F_{-\Delta f}$$ (它只表示频率搬移，不包含归一化系数)：

$$
\mathbf F_{-\Delta f}=
\begin{bmatrix}
e^{-j 2\pi \Delta f \frac{0}{N}} \\
e^{-j 2\pi \Delta f \frac{1}{N}} \\
\vdots \\
e^{-j 2\pi \Delta f \frac{n}{N}} \\
\vdots \\
e^{-j 2\pi \Delta f \frac{255}{N}}
\end{bmatrix}
$$

则：

$$
\mathbf p_{\text{adj}} = \mathbf p_{\text r} \odot \mathbf F_{-\Delta f} = s_0 \mathbf W_0 + s_1 \mathbf W_1 + \cdots + s_{125} \mathbf W_{125}+ s_{126} \mathbf W_{126}
\tag{4}
$$

上式中的 $$\mathbf p_{\text r} \odot \mathbf F_{-\Delta f}$$ 表示两个向量的对应元素相乘，得到一个新的向量。

对频率搬移之后的信号做相关计算：

$$
\begin{aligned}
\mathbf p_{\text {adj}}^{\text H} \mathbf p &= \left (s_0 \mathbf W_0^{\text H} + s_1 \mathbf W_1^{\text H} + \cdots + s_{125} \mathbf W_{125}^{\text H}+ s_{126} \mathbf W_{126}^{\text H} \right ) \\
&\quad \times (s_0 \mathbf W_0 + s_1 \mathbf W_1 + \cdots + s_{126} \mathbf W_{126}) \\
&= s_0^2 + s_1^2 + \cdots + s_{125}^2 + s_{126}^2
\end{aligned}
$$

此时的相关系数会非常强。

## 频偏过大的误检问题

如果频偏过大，而没有用假设的大频偏来做频率校正而直接做相关计算的话，会导致误检，比如 $$N_{\text{ID}}^{(2)}$$ 错误。

前面的 $$\mathbf p$$ 对应 $$N_{\text{ID}}^{(2)}=0$$；另外两个序列是它分别循环移位 43 和 86 得到的。$$N_{\text{ID}}^{(2)}=1$$ 和 $$N_{\text{ID}}^{(2)}=2$$ 对应的信号为：

$$
\mathbf p_{\text{ID}=1} = s_{43} \mathbf W_0 + \cdots + s_{126} \mathbf W_{83}+
s_{0} \mathbf W_{84} + \cdots + s_{42} \mathbf W_{126}
\tag{5}
$$

$$
\mathbf p_{\text{ID}=2} = s_{86} \mathbf W_0 + \cdots + s_{126} \mathbf W_{40}+
s_{0} \mathbf W_{41} + \cdots + s_{85} \mathbf W_{126}
\tag{6}
$$

若发送的原始信号是 $$N_{\text{ID}}^{(2)}=0$$ 的 PSS 信号，那么在频偏为正 41 个子载波的情况下，接收到的信号为：

$$
\mathbf p_{\text r} = s_0 \mathbf W_{41} + s_1 \mathbf W_{42} + \cdots + s_{83} \mathbf W_{124} + s_{84} \mathbf W_{125} + \cdots +  s_{126} \mathbf W_{167}
$$

频偏为 $$-43$$ 个子载波时，接收到的信号为：

$$
\mathbf p_{\text r} = s_0 \mathbf W_{-43} + s_1 \mathbf W_{-42} + \cdots + s_{43} \mathbf W_{0} + s_{44} \mathbf W_{1} + \cdots +  s_{126} \mathbf W_{83}
$$

整理后如表 1 所示。

**表1：不同频偏下 PSS 序列的频域位置**

| &nbsp; | $$\mathbf{W}_{-43}$$ | $$\mathbf{W}_{-42}$$ | $$\cdots$$ | $$\mathbf{W}_{-1}$$ | $$\mathbf{W}_{0}$$ | $$\mathbf{W}_{1}$$ | $$\cdots$$ | $$\mathbf{W}_{40}$$ | $$\mathbf{W}_{41}$$ | $$\mathbf{W}_{42}$$ | $$\cdots$$ | $$\mathbf{W}_{83}$$ | $$\mathbf{W}_{84}$$ | $$\mathbf{W}_{85}$$ | $$\cdots$$ | $$\mathbf{W}_{126}$$ | $$\mathbf{W}_{127}$$ | $$\cdots$$ | $$\mathbf{W}_{167}$$ | $$\cdots$$ | $$\mathbf{W}_{212}$$ |
|:--|:-:|:-:|:-:|:-:|:-:|:-:|:-:|:-:|:-:|:-:|:-:|:-:|:-:|:-:|:-:|:-:|:-:|:-:|:-:|:-:|:-:|
| ID=0 | 0 | 0 | $$\cdots$$ | 0 | <span style="background:#fff200">$$s_{0}$$</span> | $$s_{1}$$ | $$\cdots$$ | $$s_{40}$$ | $$s_{41}$$ | $$s_{42}$$ | $$\cdots$$ | $$s_{83}$$ | $$s_{84}$$ | $$s_{85}$$ | $$\cdots$$ | <span style="background:#9d9dff">$$s_{126}$$</span> | 0 | $$\cdots$$ | 0 | $$\cdots$$ | 0 |
| ID=1 | 0 | 0 | $$\cdots$$ | 0 | $$s_{43}$$ | $$s_{44}$$ | $$\cdots$$ | $$s_{83}$$ | $$s_{84}$$ | $$s_{85}$$ | $$\cdots$$ | <span style="background:#9d9dff">$$s_{126}$$</span> | <span style="background:#fff200">$$s_{0}$$</span> | $$s_{1}$$ | $$\cdots$$ | $$s_{42}$$ | 0 | $$\cdots$$ | 0 | $$\cdots$$ | 0 |
| ID=2 | 0 | 0 | $$\cdots$$ | 0 | $$s_{86}$$ | $$s_{87}$$ | $$\cdots$$ | <span style="background:#9d9dff">$$s_{126}$$</span> | <span style="background:#fff200">$$s_{0}$$</span> | $$s_{1}$$ | $$\cdots$$ | $$s_{42}$$ | $$s_{43}$$ | $$s_{44}$$ | $$\cdots$$ | $$s_{85}$$ | 0 | $$\cdots$$ | 0 | $$\cdots$$ | 0 |
| &nbsp; |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |
| Positive offset 41 SCS | 0 | 0 | $$\cdots$$ | 0 | 0 | 0 | $$\cdots$$ | 0 | <span style="background:#fff200">$$s_{0}$$</span> | $$s_{1}$$ | $$\cdots$$ | $$s_{42}$$ | $$s_{43}$$ | $$s_{44}$$ | $$\cdots$$ | $$s_{85}$$ | $$s_{86}$$ | $$\cdots$$ | $$s_{126}$$ | $$\cdots$$ | 0 |
| Negative offset 43 SCS | <span style="background:#fff200">$$s_{0}$$</span> | $$s_{1}$$ | $$\cdots$$ | $$s_{42}$$ | $$s_{43}$$ | $$s_{44}$$ | $$\cdots$$ | $$s_{83}$$ | $$s_{84}$$ | $$s_{85}$$ | $$\cdots$$ | <span style="background:#9d9dff">$$s_{126}$$</span> | 0 | 0 | $$\cdots$$ | 0 | 0 | $$\cdots$$ | 0 | $$\cdots$$ | 0 |
{: .compact-table}

从表格中很容易看出来，频偏为 41 个子载波时，不做频率补偿而直接做相关，则会被误判为 $$N_{\text{ID}}^{(2)}=2$$，因为与 $$N_{\text{ID}}^{(2)}=2$$ 相重叠的元素有 86 个($$s_0,\cdots,s_{85}$$)；若频偏为 $$-43$$ 个子载波时，会被误判为 $$N_{\text{ID}}^{(2)}=1$$，因为与 $$N_{\text{ID}}^{(2)}=1$$ 相重叠的信号有 84 个($$s_{43},\cdots,s_{126}$$)。

## 与 PSS 检测相关的几个数字信号处理的知识

1) 两个信号在时域卷积运算，得到的时域结果，如果从频域来看，得到的结果的频谱等于两个信号频谱的乘积。

一个信号 $$x(t)$$ 经过 $$h(t)$$ 的卷积作用，数学表示为：

$$
y(t)=\int_{-\infty}^{\infty}x(\tau)\,h(t-\tau)\,d\tau
$$

那么，这三个信号：输入信号 $$x(t)$$，系统信号 $$h(t)$$ 和结果信号 $$y(t)$$，在频域上的关系则是简单的乘积：

$$
Y(\omega)=X(\omega)\,H(\omega)
\tag{7}
$$

2) 如果两个信号在时域做相关运算，其定义如下（这个定义只适用于实信号，对复信号需要修正，后面会根据推导结果给出修正后的定义）：

$$
y(t)=\int_{-\infty}^{\infty}x(t+\tau)\,h(\tau)\,d\tau
\tag{8}
$$

这里做一下推导：

a) 傅里叶变换定义：

$$
Y(\omega)=\int_{-\infty}^{\infty}y(t)\,e^{-j\omega t}\,dt
$$

b) 代入 $$y(t)$$：

$$
Y(\omega)=\int_{-\infty}^{\infty}\left[\int_{-\infty}^{\infty}x(t+\tau)\,h(\tau)\,d\tau\right]e^{-j\omega t}\,dt
$$

c) 交换积分顺序（$$x,h$$ 绝对可积时成立）：

$$
Y(\omega)=\int_{-\infty}^{\infty}h(\tau)\left[\int_{-\infty}^{\infty}x(t+\tau)\,e^{-j\omega t}\,dt\right]d\tau
$$

d) 对内层积分换元，令 $$u=t+\tau$$，则 $$t=u-\tau$$，$$dt=du$$：

$$
\int_{-\infty}^{\infty}x(t+\tau)\,e^{-j\omega t}\,dt=\int_{-\infty}^{\infty}x(u)\,e^{-j\omega(u-\tau)}\,du
$$

e) 用指数恒等式 $$e^{-j\omega(u-\tau)}=e^{-j\omega u}\,e^{j\omega\tau}$$，把与 $$u$$ 无关的项提出来：

$$
\int_{-\infty}^{\infty}x(u)\,e^{-j\omega(u-\tau)}\,du=e^{j\omega\tau}\int_{-\infty}^{\infty}x(u)\,e^{-j\omega u}\,du=e^{j\omega\tau}X(\omega)
$$

f) 代回第 c) 步，$$X(\omega)$$ 与 $$\tau$$ 无关，可以提出：

$$
Y(\omega)=X(\omega)\int_{-\infty}^{\infty}h(\tau)\,e^{j\omega\tau}\,d\tau
\tag{9}
$$

由于上面公式 (9) 中的 $$\int_{-\infty}^{\infty}h(\tau)\,e^{j\omega\tau}\,d\tau$$ 并不是 $$h(t)$$ 的傅里叶变换，因此，还不能得出类似于卷积情况下公式 (7) 的结果。

因此，需要对做相关运算的定义公式 (8) 做一个修改，对第二个信号取共轭：

$$
y(t)=\int_{-\infty}^{\infty}x(t+\tau)\,h^*(\tau)\,d\tau
\tag{10}
$$

那么第 f) 步的公式 (9) 就变成：

$$
\begin{aligned}
Y(\omega)&=X(\omega)\int_{-\infty}^{\infty}h^*(\tau)\,e^{j\omega\tau}\,d\tau \\
&=X(\omega)\left (\int_{-\infty}^{\infty}h(\tau)\,e^{-j\omega\tau}\,d\tau \right )^* \\
&= X(\omega) H^*(\omega)
\end{aligned}
$$

所以，对于相关运算，我们得到如下关系式：

$$
\begin{aligned}
&y(t)=\int_{-\infty}^{\infty}x(t+\tau)\,h^*(\tau)\,d\tau \\
&Y(\omega)= X(\omega) H^*(\omega)
\end{aligned}
$$

令 $$t = 0$$，那么：

$$
y(0)=\int_{-\infty}^{\infty}x(\tau)\,h^*(\tau)\,d\tau
\tag{11}
$$

而且，若对 $$Y(\omega)$$ 做傅里叶反变换，得到：

$$
y(t) = \frac{1}{2\pi} \int_{-\infty}^{\infty} Y(\omega) e^{j\omega t} d \omega
= \frac{1}{2\pi} \int_{-\infty}^{\infty} X(\omega) H^*(\omega) e^{j\omega t} d \omega
$$

同样，令 $$t = 0$$，则：

$$
y(0) = \frac{1}{2\pi} \int_{-\infty}^{\infty} Y(\omega) e^{j\omega \times 0}  d \omega = \frac{1}{2\pi} \int_{-\infty}^{\infty} X(\omega) H^*(\omega) d \omega
\tag{12}
$$

综合公式 (11) 和 (12)，得到等式：

$$
\int_{-\infty}^{\infty}x(\tau)\,h^*(\tau)\,d\tau = \frac{1}{2\pi} \int_{-\infty}^{\infty} X(\omega) H^*(\omega) d \omega
$$

对于离散信号，也是一样的，只是积分变成求和（其中 $$N$$ 是信号长度，$$X(k)$$、$$H(k)$$ 分别是 $$x(n)$$、$$h(n)$$ 的 $$N$$ 点 DFT）：

$$
\sum_{n=0}^{N-1} x(n)\,h^*(n) = \frac{1}{N} \sum_{k=0}^{N-1} X(k) H^*(k)
$$

这个等式就是帕塞瓦尔（Parseval）定理的一般形式。

## 有限离散信号相关运算的公式推导

前面讨论了连续信号且信号长度是无限的情况下，两个信号的相关计算，可以在频域来考虑，将一个信号的频谱与另一个信号频谱的共轭逐元素相乘，然后做傅里叶反变换转到时域，则得到不同延时下的相关系数。

现在我们把信号限定在两个有限的离散信号上，则需要有点微小的改变，下面我们做一个推导。

设信号 $$x(n)$$ 长度为 $$N$$，另一个信号 $$h(n)$$ 长度为 $$M$$，假定 $$N > M$$。

则相关计算的公式为：

$$
r(m) = \sum_{i=0}^{M-1} x(m+i) h^*(i),\, m=0,1,\cdots,N-1
\tag{13}
$$

对上式做 $$N$$ 点的傅里叶变换($$k=0,1,\cdots,N-1$$)：

$$
\begin{aligned}
R(k) &= \sum_{m=0}^{N-1} r(m) e^{-j\frac{2\pi m k}{N}} \\
&= \sum_{m=0}^{N-1} \left \{ \left (\sum_{i=0}^{M-1} x(m+i) h^*(i)\right ) e^{-j\frac{2\pi m k}{N}} \right \}
\end{aligned}
\tag{14}
$$

交换求和顺序：

$$
\begin{aligned}
R(k) &=  \sum_{i=0}^{M-1} \left \{ \sum_{m=0}^{N-1} x(m+i) h^*(i) e^{-j\frac{2\pi m k}{N}} \right \} \\
&=  \sum_{i=0}^{M-1} \left \{  h^*(i) \left (\sum_{m=0}^{N-1} x(m+i) e^{-j\frac{2\pi m k}{N}} \right )\right \} \\
\end{aligned}
\tag{15}
$$

做求和变量代换，令 $$n=m+i$$, 则 $$m=n-i$$:

$$
\begin{aligned}
R(k) &=  \sum_{i=0}^{M-1} \left \{  h^*(i) \left (\sum_{n=i}^{N-1+i} x(n) e^{-j\frac{2\pi (n-i) k}{N}} \right )\right \} \\
&= \sum_{i=0}^{M-1} \left \{  h^*(i) \left (\sum_{n=i}^{N-1+i} x(n) e^{-j\frac{2\pi n k}{N}} e^{j\frac{2\pi i k}{N}} \right )\right \} \\
&= \sum_{i=0}^{M-1} \left \{  h^*(i) e^{j\frac{2\pi i k}{N}}  \left (\sum_{n=i}^{N-1+i} x(n) e^{-j\frac{2\pi n k}{N}} \right )\right \} \\
\end{aligned}
\tag{16}
$$

上面这个公式中，最右边括号里面的求和，与 $$i$$ 有关，而且，当 $$i>0$$ 时，从 $$x(N)$$ 到 $$x(N-1+i)$$ 是没有定义的。

这里需要做一个很重要的约定，才能让后面的结果是优美的，与前面无限连续情况下的结果保持一致。即假定 **$$x(n)$$ 是一个周期序列，周期是 $$N$$，那么 $$x(N) = x(0)$$, $$x(N+1)=x(1),\cdots$$**.

而且容易看出来 $$e^{-j\frac{2\pi n k}{N}}$$ 也是以 $$N$$ 为周期的函数.  例如 $$i=2$$，那么：

$$
\begin{aligned}
n=N, \, \, \, \, \, \, \, \, \, \, \, \, &x(N)e^{-j\frac{2\pi n k}{N}} = x(0)e^{-j\frac{2\pi N k}{N}} = x(0) e^{-j\frac{2\pi 0 k}{N}} \\
n=N+1, \, \, &x(N+1)e^{-j\frac{2\pi n k}{N}} = x(1)e^{-j\frac{2\pi (N+1) k}{N}} = x(1) e^{-j\frac{2\pi 1 k}{N}} \\
\end{aligned}
\tag{17}
$$

从$$n=2$$ 到 $$n=N-1$$:

$$
x(2) e^{-j\frac{2\pi 2 k}{N}}  + x(3) e^{-j\frac{2\pi 3 k}{N}} + \cdots + x(N-1) e^{-j\frac{2\pi (N-1) k}{N}}
\tag{18}
$$

则：

$$
\small
\begin{aligned}
&\sum_{n=2}^{N+1} x(n) e^{-j\frac{2\pi n k}{N}}  \\
&=  x(2) e^{-j\frac{2\pi 2 k}{N}}  + x(3) e^{-j\frac{2\pi 3 k}{N}} + \cdots + x(N-1) e^{-j\frac{2\pi (N-1) k}{N}} + x(0) e^{-j\frac{2\pi 0 k}{N}} + x(1) e^{-j\frac{2\pi 1 k}{N}} \\
&= x(0) e^{-j\frac{2\pi 0 k}{N}} + x(1) e^{-j\frac{2\pi 1 k}{N}}+x(2) e^{-j\frac{2\pi 2 k}{N}}  + x(3) e^{-j\frac{2\pi 3 k}{N}} + \cdots + x(N-1) e^{-j\frac{2\pi (N-1) k}{N}} \\
&= \sum_{n=0}^{N-1} x(n) e^{-j\frac{2\pi n k}{N}} \\
&= X(k)
\end{aligned}
\tag{19}
$$

对其他 $$i$$ 同理，该求和的结果都是 $$X(k)$$。代入公式 (16) 得到：

$$
\begin{aligned}
R(k) &= \sum_{i=0}^{M-1} \left \{  h^*(i) e^{j\frac{2\pi i k}{N}}  X(k)\right \} \\
&= X(k)\sum_{i=0}^{M-1} \left \{  h^*(i) e^{j\frac{2\pi i k}{N}}  \right \}  \\
&= X(k)\sum_{i=0}^{M-1} \left \{  h(i) e^{-j\frac{2\pi i k}{N}}  \right \}^* \\
&= X(k) H^*(k)
\end{aligned}
\tag{20}
$$

对 $$R(k)$$ 做傅里叶反变换，就得到 $$r(m)$$:

$$
\begin{aligned}
r(m) &= \operatorname{IDFT}(X(k) H^*(k)) \\
&= \frac{1}{N} \sum_{k=0}^{N-1} X(k) H^*(k)  e^{j\frac{2\pi m k}{N}}
\end{aligned}
\tag{21}
$$

其中， $$H(k)$$ 是 $$h(n)$$ 补零到 $$N$$ 点后的 DFT。

这里需要特别再强调一下：

这个优美的公式能成立的前提条件是：这个相关的计算是循环相关，即$$x$$ 的下标索引越界的时候需要回卷到信号的开头。 如图 5 所示。

![图5：循环相关示意图](/img/5G_NR_Preliminary/SSB/circular_correlation_zh.png){: .fig-70}

*图5：循环相关示意图*

所以，对于 $$r(N-M+1)$$ 开始的相关系数，因为$$x(N-M+1),x(N-M+2),\cdots,x(N-1)$$ 数量为 $$M-1$$ 个，少于 $$M$$ 个， 这几个系数是回卷后得到的系数。

一种情况是，我们不关心后面有回卷情况的相关系数，那么，我们只需要取 $$r(0),\cdots , r(N-M)$$这 $$N-M+1$$ 个系数即可。

如果是对于一个很长的 $$x(n)$$ 与一个很短的 $$h(n)$$ 做相关计算，我们也可以进一步降低计算量，也可以降低对临时存储空间的需求，有两种算法，一种叫 overlap-save，另外一种叫 overlap-add. 后面我们分别来做讲解。

### overlap-save

如果$$x(n)$$ 很长，例如做 PSS 搜索的时候，进来的信号可能是 25ms 的数据，长度可能为几十万。而 PSS 信号可能很短，那么对一个很长的信号做傅里叶变换，第一是很耗时，第二，需要大量的存储空间来暂存中间变量。为了克服以上两个困难，我们把 $$x(n)$$ 分成几段来分别处理。我们先以一个简单的例子来讲解，后面再总结。

例如 $$x(n)$$ 总长 200， $$h(n)$$ 总长是 10.  我们用长度为 100 的傅里叶变换来做。

先对 $$h(n)$$ 做 长度为 100 的傅里叶变换，得到 $$H(0),\cdots,H(99)$$.

a) 取 $$x(0),\cdots, x(99)$$做傅里叶变换，得到 $$X_1(0),\cdots,X_1(99)$$，那么, 计算 $$R_1(k) = X_1(k) H^*(k)$$，再对 $$R_1(k)$$ 做傅里叶反变换，得到 $$r_1(0),\cdots,r_1(90),r_1(91),\cdots,r_1(99)$$，因为$$r_1(91),\cdots,r_1(99)$$ 是回卷后的相关系数，不是我们想要的，故舍弃掉，只保留 $$r_1(0),\cdots,r_1(90)$$. 如图 6 中的 “第1段” 所示。

b)取第二段，这个时候不是从 $$x(100)$$取，而是从 $$x(91)$$ 开始取。取 $$x(91),\cdots,x(190)$$, 同样对其做傅里叶变换，得到 $$X_2(0),\cdots,X_2(99)$$，那么, 计算 $$R_2(k) = X_2(k) H^*(k)$$，再对 $$R_2(k)$$ 做傅里叶反变换，得到 $$r_2(0),\cdots,r_2(90),r_2(91),\cdots,r_2(99)$$，因为$$r_2(91),\cdots,r_2(99)$$ 是回卷后的相关系数，不是我们想要的，故舍弃掉，只保留 $$r_2(0),\cdots,r_2(90)$$.如图 6 中的 “第2段” 所示。

c) 取第三段，这个时候不是从 $$x(191)$$取，而是从 $$x(182)$$ 开始取。取 $$x(182),\cdots,x(199)$$, 因为只有 18个值，后面补 82 个 0 到 100 个，同样对其做傅里叶变换，得到 $$X_3(0),\cdots,X_3(99)$$，那么, 计算 $$R_3(k) = X_3(k) H^*(k)$$，再对 $$R_3(k)$$ 做傅里叶反变换，得到 $$r_3(0),\cdots,r_3(8),r_3(9),\cdots,r_3(90),r_3(91),\cdots,r_3(99)$$，因为$$r_3(9),\cdots,r_3(90)$$要么只用了一部分 $$x(n)$$，其余是 0，要么用到的全是 0，所以这部分也不是我们想要的。另外因为$$r_3(91),\cdots,r_3(99)$$ 是回卷后的相关系数，也不是我们想要的，故也舍弃掉，只保留 $$r_3(0),\cdots,r_3(8)$$.如图 6 中的 “第3段” 所示。

所以，我们得到 $$r_1(0),\cdots,r_1(90),r_2(0),\cdots,r_2(90),r_3(0),\cdots,r_3(8)$$. 总共 91 + 91 + 9 = 191 个相关系数。如图 6 中的 “拼接” 所示。

![图6：overlap-save 算法示意图](/img/5G_NR_Preliminary/SSB/overlap_save_zh.png){: .fig-70}

*图6：overlap-save 算法示意图*

总结一下， overlap-save 的做法，是把计算结果中回卷的系数舍弃掉，而在取原始输入数据的时候，则有 overlap，例如第一次取 0 到 99,那么第二次取的时候，要有一部分重叠来取，即取 91 到 190.  而下一个算法的思想是取数据不 overlap，但是对结果做一点后处理。

### overlap-add

这个算法还是分段取，我们仍然以下面这些参数作为示例先演示一遍：$$x(n)$$ 总长 200， $$h(n)$$ 总长是 10.  我们用长度为 100 的傅里叶变换来做。

先对 $$h(n)$$ 做 长度为 100 的傅里叶变换，得到 $$H(0),\cdots,H(99)$$.

a) 如图 7 中的“第1段”所示： 取 $$x(0),\cdots,x(90)$$, 共 91 个数据，然后在后面补上 9 个 0，凑成 100 个数据，然后对这 100 个数据做傅里叶变换，得到 $$X_1(0),\cdots,X_1(99)$$，那么, 计算 $$R_1(k) = X_1(k) H^*(k)$$，再对 $$R_1(k)$$ 做傅里叶反变换，得到 $$r_1(0),\cdots,r_1(90),r_1(91),\cdots,r_1(99)$$，因为$$r_1(91),\cdots,r_1(99)$$ 是回卷后的相关系数, 也可以认为是负延时(Negative Delay)的相关，即 $$h(n)$$ 比 $$x(n)$$ 早。例如 $$r_1(91)$$，可以认为延时是 -9 的相关系数，即 $$h(n)$$ 比 $$x(n)$$ 早 9 个样点的时间。 所以，重排这些相关系数，变成：$$r_1(91),\cdots,r_1(99),r_1(0),\cdots,r_1(90)$$. 另外，这里的 $$r_1(82),\cdots, r_1(90)$$ 只有部分 $$x(n)$$ 数据参与相关，其余为 0。如下:

$$
\begin{aligned}
r_1(82) &= x(82)h^*(0)+\cdots+x(90)h^*(8)+0\times h^*(9) \\
r_1(83) &= x(83)h^*(0)+\cdots+x(90)h^*(7)+0\times h^*(8)+0\times h^*(9) \\
r_1(84) &= x(84)h^*(0)+\cdots+x(90)h^*(6)+0\times h^*(7)+\cdots+0\times h^*(9) \\
r_1(85) &= x(85)h^*(0)+\cdots+x(90)h^*(5)+0\times h^*(6)+\cdots+0\times h^*(9) \\
r_1(86) &= x(86)h^*(0)+\cdots+x(90)h^*(4)+0\times h^*(5)+\cdots+0\times h^*(9) \\
r_1(87) &= x(87)h^*(0)+\cdots+x(90)h^*(3)+0\times h^*(4)+\cdots+0\times h^*(9) \\
r_1(88) &= x(88)h^*(0)+\cdots+x(90)h^*(2)+0\times h^*(3)+\cdots+0\times h^*(9) \\
r_1(89) &= x(89)h^*(0)+x(90)h^*(1)+0\times h^*(2)+\cdots+0\times h^*(9) \\
r_1(90) &= x(90)h^*(0)+0\times h^*(1)+\cdots+0\times h^*(9) \\
\end{aligned}
\tag{22}
$$

![图7：overlap-add 算法示意图](/img/5G_NR_Preliminary/SSB/overlap_add_zh.png){: .fig-70}

*图7：overlap-add 算法示意图*

b)如图 7 中的“第2段”所示： 取 $$x(91),\cdots,x(181)$$, 共 91 个数据，这是接着上一个步骤顺序取，没有重叠，同样在后面补上 9 个 0，凑成 100 个数据，然后对这 100 个数据做傅里叶变换，得到 $$X_2(0),\cdots,X_2(99)$$，那么, 计算 $$R_2(k) = X_2(k) H^*(k)$$，再对 $$R_2(k)$$ 做傅里叶反变换，得到 $$r_2(0),\cdots,r_2(90),r_2(91),\cdots,r_2(99)$$，因为$$r_2(91),\cdots,r_2(99)$$ 是回卷后的相关系数, 也可以认为是负延时(Negative Delay)的相关，即 $$h(n)$$ 比 $$x(n)$$ 早,例如 $$r_2(91)$$，可以认为延时是 -9 的相关系数，即 $$h(n)$$ 比 $$x(n)$$ 早 9 个样点的时间。因为在上一个步骤中的 $$r_1(82),\cdots,r_1(90)$$ 的相关系数是不完整的，10个乘累加计算中只有一部分是 $$x(n)$$ 数据，而在第二个步骤的回卷的部分刚好可以补齐，我们把这个步骤中回卷的几个相关系数列出来：

$$
\small
\begin{aligned}
r_2(91) &= 0\times h^*(0)+\cdots+0\times h^*(8) + x(91)h^*(9) = r_2(-9)\\
r_2(92) &= 0\times h^*(0)+\cdots+0\times h^*(7) + x(91)h^*(8) + x(92)h^*(9)= r_2(-8)\\
r_2(93) &= 0\times h^*(0)+\cdots+0\times h^*(6) + x(91)h^*(7) + \cdots+ x(93)h^*(9)= r_2(-7)\\
r_2(94) &= 0\times h^*(0)+\cdots+0\times h^*(5) + x(91)h^*(6) + \cdots+ x(94)h^*(9)= r_2(-6)\\
r_2(95) &= 0\times h^*(0)+\cdots+0\times h^*(4) + x(91)h^*(5) + \cdots+ x(95)h^*(9)= r_2(-5)\\
r_2(96) &= 0\times h^*(0)+\cdots+0\times h^*(3) + x(91)h^*(4) + \cdots+ x(96)h^*(9)= r_2(-4)\\
r_2(97) &= 0\times h^*(0)+\cdots+0\times h^*(2) + x(91)h^*(3) + \cdots+ x(97)h^*(9)= r_2(-3)\\
r_2(98) &= 0\times h^*(0)+\cdots+0\times h^*(1) + x(91)h^*(2) + \cdots+ x(98)h^*(9)= r_2(-2)\\
r_2(99) &= 0\times h^*(0) + x(91)h^*(1) + \cdots+ x(99)h^*(9)= r_2(-1)\\
\end{aligned}
\tag{23}
$$

对比 (22) 和 (23)，可以看到刚好可以互相补齐。补齐后的结果如下：

$$
\begin{aligned}
r_1(82) + r_2(-9) = x(82)h^*(0) + \cdots + x(91) h^*(9) \\
r_1(83) + r_2(-8) = x(83)h^*(0) + \cdots + x(92) h^*(9) \\
r_1(84) + r_2(-7) = x(84)h^*(0) + \cdots + x(93) h^*(9) \\
r_1(85) + r_2(-6) = x(85)h^*(0) + \cdots + x(94) h^*(9) \\
r_1(86) + r_2(-5) = x(86)h^*(0) + \cdots + x(95) h^*(9) \\
r_1(87) + r_2(-4) = x(87)h^*(0) + \cdots + x(96) h^*(9) \\
r_1(88) + r_2(-3) = x(88)h^*(0) + \cdots + x(97) h^*(9) \\
r_1(89) + r_2(-2) = x(89)h^*(0) + \cdots + x(98) h^*(9) \\
r_1(90) + r_2(-1) = x(90)h^*(0) + \cdots + x(99) h^*(9) \\
\end{aligned}
\tag{24}
$$

所以，重排这些相关系数，变成：$$r_2(91),\cdots,r_2(99),r_2(0),\cdots,r_2(90)$$.

与第一步得到的 $$r_1(0),\cdots,r_1(81),r_1(82),\cdots, r_1(90)$$ 错开相加，让 $$r_2(91)$$ 对齐 $$r_1(82)$$.

$$
\begin{aligned}
r_1(0),\cdots,r_1(81),&r_1(82),\cdots, r_1(90) \\
&\ \ \   +,\ \ \  \cdots ,\ \  + \\
&r_2(91),\cdots,r_2(99),r_2(0),\cdots,r_2(90) \\
\end{aligned}
\tag{25}
$$

为了与下一步衔接，这一阶段的 $$r_2(82),\cdots,r_2(90)$$ 需要被下一阶段用到，列在下面：

$$
\begin{aligned}
r_2(82) &= x(173)h^*(0)+\cdots+x(181)h^*(8)+0\times h^*(9) \\
r_2(83) &= x(174)h^*(0)+\cdots+x(181)h^*(7)+0\times h^*(8)+0\times h^*(9) \\
r_2(84) &= x(175)h^*(0)+\cdots+x(181)h^*(6)+0\times h^*(7)+\cdots+0\times h^*(9) \\
r_2(85) &= x(176)h^*(0)+\cdots+x(181)h^*(5)+0\times h^*(6)+\cdots+0\times h^*(9) \\
r_2(86) &= x(177)h^*(0)+\cdots+x(181)h^*(4)+0\times h^*(5)+\cdots+0\times h^*(9) \\
r_2(87) &= x(178)h^*(0)+\cdots+x(181)h^*(3)+0\times h^*(4)+\cdots+0\times h^*(9) \\
r_2(88) &= x(179)h^*(0)+\cdots+x(181)h^*(2)+0\times h^*(3)+\cdots+0\times h^*(9) \\
r_2(89) &= x(180)h^*(0)+x(181)h^*(1)+0\times h^*(2)+\cdots+0\times h^*(9) \\
r_2(90) &= x(181)h^*(0)+0\times h^*(1)+\cdots+0\times h^*(9) \\
\end{aligned}
\tag{26}
$$

c) 如图 7 中的“第3段”所示：取第三段，继续顺序取，即取 $$x(182),\cdots,x(199)$$，后面补上82个 0 到 100 个。类似的步骤得到:

$$
r_3(0),\cdots, r_3(8),r_3(9),\cdots,r_3(17),\cdots,r_3(90), r_3(91),\cdots,r_3(99)
$$

其中：

$$
\small
\begin{aligned}
r_3(91) &= 0\times h^*(0)+\cdots+0\times h^*(8) + x(182)h^*(9) = r_3(-9)\\
r_3(92) &= 0\times h^*(0)+\cdots+0\times h^*(7) + x(182)h^*(8) + x(183)h^*(9)= r_3(-8)\\
r_3(93) &= 0\times h^*(0)+\cdots+0\times h^*(6) + x(182)h^*(7) + \cdots+ x(184)h^*(9)= r_3(-7)\\
r_3(94) &= 0\times h^*(0)+\cdots+0\times h^*(5) + x(182)h^*(6) + \cdots+ x(185)h^*(9)= r_3(-6)\\
r_3(95) &= 0\times h^*(0)+\cdots+0\times h^*(4) + x(182)h^*(5) + \cdots+ x(186)h^*(9)= r_3(-5)\\
r_3(96) &= 0\times h^*(0)+\cdots+0\times h^*(3) + x(182)h^*(4) + \cdots+ x(187)h^*(9)= r_3(-4)\\
r_3(97) &= 0\times h^*(0)+\cdots+0\times h^*(2) + x(182)h^*(3) + \cdots+ x(188)h^*(9)= r_3(-3)\\
r_3(98) &= 0\times h^*(0)+\cdots+0\times h^*(1) + x(182)h^*(2) + \cdots+ x(189)h^*(9)= r_3(-2)\\
r_3(99) &= 0\times h^*(0) + x(182)h^*(1) + \cdots+ x(190)h^*(9)= r_3(-1)\\
\end{aligned}
\tag{27}
$$

重排错位相加：

$$
\begin{aligned}
r_2(0),\cdots,r_2(81),&r_2(82),\cdots, r_2(90) \\
&\ \ \   +,\ \ \  \cdots ,\ \  + \\
&r_3(91),\cdots,r_3(99),r_3(0),\cdots,r_3(8) \\
\end{aligned}
\tag{28}
$$

所以，如图 7 中的“错位相加”所示：三个步骤重排相加后得到：

$$
\begin{aligned}
r_1(0),\cdots,r_1(81),&r_1(82),\cdots, r_1(90) \\
&\ \ \   +,\ \ \  \cdots ,\ \  + \\
&r_2(91),\cdots,r_2(99),r_2(0),\cdots,r_2(82),\cdots,r_2(90) \\
&\ \ \ \ \ \ \ \ \ \ \ \ \ \ \ \ \ \ \ \ \ \ \ \ \ \ \ \ \ \ \ \ \ \ \ \ \ \ \ \ \   +,\ \ \  \cdots ,\ \  + \\
&\ \ \ \ \ \ \ \ \ \ \ \ \ \ \ \ \ \ \ \ \ \ \ \ \ \ \ \ \ \ \ \ \ \ \ \ \ \ \ r_3(91),\cdots,r_3(99),r_3(0),\cdots,r_3(8) \\
\end{aligned}
\tag{29}
$$

总计得到 191 个相关系数。这里舍弃了 $$r_1(91),\cdots,r_1(99)$$（负延时，前面没有数据段可以补齐）和 $$r_3(9),\cdots,r_3(90)$$（$$x(n)$$ 数据不完整或全为 0）。

总结一下，overlap-add 的做法，是取原始输入数据的时候没有 overlap，按顺序分段读取，并在每段后面补零；而在处理计算结果的时候，把本段尾部回卷的系数（负延时部分）重排到最前面，再与前一段尾部不完整的系数对齐相加，从而得到完整的相关系数。
