---
layout: default
title: "PSS 检测的数学推导"
back_url: /index.html?lang=zh
---
# PSS 检测的数学推导

(演示代码在：[python: pss dection](https://github.com/taichiorange/leba_math/blob/main/5G_NR_Preliminary/pss_detection/pss_search.py))

设长度为 127 的 PSS 频域信号为 $$s_i, i=0,1,\cdots,126$$。PSS 所在的 OFDM 符号，用的是 256 个点的采样，采样率用 $$N$$ 表示，$$N = 256 f_{\text{SCS}}$$，则 PSS 所在的这个 OFDM 符号的时域信号为(暂时先不考虑循环前缀)：
$$
p(n) = \frac{1}{\sqrt{256}} \left ( s_0 e^{j 2\pi \times 0\times f_{\text{SCS}} \frac{n}{N}} + s_1 e^{j 2\pi \times 1\times f_{\text{SCS}} \frac{n}{N}} + \cdots + s_{126} e^{j 2\pi \times 126\times f_{\text{SCS}} \frac{n}{N}} \right ), \ n=0,1,\cdots, 255. \tag{1}
$$

因为 $$n=0,1,\cdots, 255$$，所以，上面的公式用向量的方式来表示就是：

$$
\mathbf p = s_0 \mathbf W_0 + s_1 \mathbf W_1 + \cdots + s_{126} \mathbf W_{126} \tag{2}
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
\qquad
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
\mathbf p_{\text r} = s_0 \mathbf W_1 + s_1 \mathbf W_2 + \cdots + s_{125} \mathbf W_{126}+ s_{126} \mathbf W_{127} \tag{3}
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
\mathbf p_{\text{adj}} = \mathbf p_{\text r} \odot \mathbf F_{-\Delta f} = s_0 \mathbf W_0 + s_1 \mathbf W_1 + \cdots + s_{125} \mathbf W_{125}+ s_{126} \mathbf W_{126} \tag{4}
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
s_{0} \mathbf W_{84} + \cdots + s_{42} \mathbf W_{126} \tag{5}
$$

$$
\mathbf p_{\text{ID}=2} = s_{86} \mathbf W_0 + \cdots + s_{126} \mathbf W_{40}+
s_{0} \mathbf W_{41} + \cdots + s_{85} \mathbf W_{126} \tag{6}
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
