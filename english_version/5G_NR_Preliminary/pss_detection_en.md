---
layout: default
title: "Mathematical Derivation of PSS Detection"
back_url: /index.html?lang=en
lang: en
---
# Mathematical Derivation of PSS Detection

(demo code：[python: pss dection](https://github.com/taichiorange/leba_math/blob/main/5G_NR_Preliminary/pss_detection/pss_search.py))

Let the frequency-domain PSS signal of length 127 be $$s_i, i=0,1,\cdots,126$$. The OFDM symbol carrying the PSS is sampled with 256 points. Let the sampling rate be $$N$$, with $$N = 256 f_{\text{SCS}}$$. Then the time-domain signal of the OFDM symbol carrying the PSS is (ignoring the cyclic prefix for now):

$$
p(n) = \frac{1}{\sqrt{256}} \left ( s_0 e^{j 2\pi \times 0\times f_{\text{SCS}} \frac{n}{N}} + s_1 e^{j 2\pi \times 1\times f_{\text{SCS}} \frac{n}{N}} + \cdots + s_{126} e^{j 2\pi \times 126\times f_{\text{SCS}} \frac{n}{N}} \right ), \ n=0,1,\cdots, 255. \tag{1}
$$

Since $$n=0,1,\cdots, 255$$, the equation above can be written in vector form as:

$$
\mathbf p = s_0 \mathbf W_0 + s_1 \mathbf W_1 + \cdots + s_{126} \mathbf W_{126} \tag{2}
$$

where $$\mathbf p$$ and $$\mathbf W_k$$ are both vectors:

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

Since $$N = 256 f_{\text{SCS}}$$, the $$n$$-th element of $$\mathbf W_k$$ is $$\frac{1}{\sqrt{256}} e^{j 2\pi kn/256}$$, where $$\frac{1}{\sqrt{256}}$$ is the normalization factor. After normalization the vectors $$\mathbf W_k$$ are orthonormal, that is, $$\mathbf W_k^{\text H} \mathbf W_k = 1$$, while for $$k \neq m$$ (where $$k, m$$ do not differ by an integer multiple of 256), $$\mathbf W_k^{\text H} \mathbf W_m = 0$$.

Suppose the received PSS signal has a frequency offset of one subcarrier spacing, $$\Delta f = f_{\text{SCS}}$$. Then the received signal becomes:

$$
\mathbf p_{\text r} = s_0 \mathbf W_1 + s_1 \mathbf W_2 + \cdots + s_{125} \mathbf W_{126}+ s_{126} \mathbf W_{127} \tag{3}
$$

If the correlation is computed at the position aligned with the PSS OFDM symbol, then:

$$
\begin{aligned}
\mathbf p_{\text r}^{\text H} \mathbf p &= \left (s_0 \mathbf W_1^{\text H} + s_1 \mathbf W_2^{\text H} + \cdots + s_{125} \mathbf W_{126}^{\text H}+ s_{126} \mathbf W_{127}^{\text H} \right ) \\
&\quad \times (s_0 \mathbf W_0 + s_1 \mathbf W_1 + \cdots + s_{126} \mathbf W_{126}) \\
&= s_0 s_1 + s_1 s_2 + \cdots + s_{125} s_{126}
\end{aligned}
$$

This correlation magnitude is relatively small.

If the received signal is first corrected with a large hypothesized frequency offset, alignment becomes easy. Suppose the frequency shift we apply is $$-\Delta f$$. Define the frequency-shift vector $$\mathbf F_{-\Delta f}$$ (it only represents the frequency shift and does not include the normalization factor):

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

Then:

$$
\mathbf p_{\text{adj}} = \mathbf p_{\text r} \odot \mathbf F_{-\Delta f} = s_0 \mathbf W_0 + s_1 \mathbf W_1 + \cdots + s_{125} \mathbf W_{125}+ s_{126} \mathbf W_{126} \tag{4}
$$

Here $$\mathbf p_{\text r} \odot \mathbf F_{-\Delta f}$$ denotes the element-wise product of the two vectors, which gives a new vector.

Correlate the frequency-shifted signal:

$$
\begin{aligned}
\mathbf p_{\text {adj}}^{\text H} \mathbf p &= \left (s_0 \mathbf W_0^{\text H} + s_1 \mathbf W_1^{\text H} + \cdots + s_{125} \mathbf W_{125}^{\text H}+ s_{126} \mathbf W_{126}^{\text H} \right ) \\
&\quad \times (s_0 \mathbf W_0 + s_1 \mathbf W_1 + \cdots + s_{126} \mathbf W_{126}) \\
&= s_0^2 + s_1^2 + \cdots + s_{125}^2 + s_{126}^2
\end{aligned}
$$

In this case the correlation is very strong.

## False Detection Caused by a Large Frequency Offset

If the frequency offset is too large, and the correlation is computed directly without first correcting the frequency with a large hypothesized offset, false detection results, for example a wrong $$N_{\text{ID}}^{(2)}$$.

The $$\mathbf p$$ above corresponds to $$N_{\text{ID}}^{(2)}=0$$; the other two sequences are obtained by cyclically shifting it by 43 and 86, respectively. The signals corresponding to $$N_{\text{ID}}^{(2)}=1$$ and $$N_{\text{ID}}^{(2)}=2$$ are:

$$
\mathbf p_{\text{ID}=1} = s_{43} \mathbf W_0 + \cdots + s_{126} \mathbf W_{83}+
s_{0} \mathbf W_{84} + \cdots + s_{42} \mathbf W_{126} \tag{5}
$$

$$
\mathbf p_{\text{ID}=2} = s_{86} \mathbf W_0 + \cdots + s_{126} \mathbf W_{40}+
s_{0} \mathbf W_{41} + \cdots + s_{85} \mathbf W_{126} \tag{6}
$$

If the transmitted signal is the PSS with $$N_{\text{ID}}^{(2)}=0$$, then with a positive frequency offset of 41 subcarriers the received signal is:

$$
\mathbf p_{\text r} = s_0 \mathbf W_{41} + s_1 \mathbf W_{42} + \cdots + s_{83} \mathbf W_{124} + s_{84} \mathbf W_{125} + \cdots +  s_{126} \mathbf W_{167}
$$

With a frequency offset of $$-43$$ subcarriers, the received signal is:

$$
\mathbf p_{\text r} = s_0 \mathbf W_{-43} + s_1 \mathbf W_{-42} + \cdots + s_{43} \mathbf W_{0} + s_{44} \mathbf W_{1} + \cdots +  s_{126} \mathbf W_{83}
$$

These results are summarized in Table 1.

**Table 1: Frequency-domain position of the PSS sequence under different frequency offsets**

| &nbsp; | $$\mathbf{W}_{-43}$$ | $$\mathbf{W}_{-42}$$ | $$\cdots$$ | $$\mathbf{W}_{-1}$$ | $$\mathbf{W}_{0}$$ | $$\mathbf{W}_{1}$$ | $$\cdots$$ | $$\mathbf{W}_{40}$$ | $$\mathbf{W}_{41}$$ | $$\mathbf{W}_{42}$$ | $$\cdots$$ | $$\mathbf{W}_{83}$$ | $$\mathbf{W}_{84}$$ | $$\mathbf{W}_{85}$$ | $$\cdots$$ | $$\mathbf{W}_{126}$$ | $$\mathbf{W}_{127}$$ | $$\cdots$$ | $$\mathbf{W}_{167}$$ | $$\cdots$$ | $$\mathbf{W}_{212}$$ |
|:--|:-:|:-:|:-:|:-:|:-:|:-:|:-:|:-:|:-:|:-:|:-:|:-:|:-:|:-:|:-:|:-:|:-:|:-:|:-:|:-:|:-:|
| ID=0 | 0 | 0 | $$\cdots$$ | 0 | <span style="background:#fff200">$$s_{0}$$</span> | $$s_{1}$$ | $$\cdots$$ | $$s_{40}$$ | $$s_{41}$$ | $$s_{42}$$ | $$\cdots$$ | $$s_{83}$$ | $$s_{84}$$ | $$s_{85}$$ | $$\cdots$$ | <span style="background:#9d9dff">$$s_{126}$$</span> | 0 | $$\cdots$$ | 0 | $$\cdots$$ | 0 |
| ID=1 | 0 | 0 | $$\cdots$$ | 0 | $$s_{43}$$ | $$s_{44}$$ | $$\cdots$$ | $$s_{83}$$ | $$s_{84}$$ | $$s_{85}$$ | $$\cdots$$ | <span style="background:#9d9dff">$$s_{126}$$</span> | <span style="background:#fff200">$$s_{0}$$</span> | $$s_{1}$$ | $$\cdots$$ | $$s_{42}$$ | 0 | $$\cdots$$ | 0 | $$\cdots$$ | 0 |
| ID=2 | 0 | 0 | $$\cdots$$ | 0 | $$s_{86}$$ | $$s_{87}$$ | $$\cdots$$ | <span style="background:#9d9dff">$$s_{126}$$</span> | <span style="background:#fff200">$$s_{0}$$</span> | $$s_{1}$$ | $$\cdots$$ | $$s_{42}$$ | $$s_{43}$$ | $$s_{44}$$ | $$\cdots$$ | $$s_{85}$$ | 0 | $$\cdots$$ | 0 | $$\cdots$$ | 0 |
| &nbsp; |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |
| Positive offset 41 SCS | 0 | 0 | $$\cdots$$ | 0 | 0 | 0 | $$\cdots$$ | 0 | <span style="background:#fff200">$$s_{0}$$</span> | $$s_{1}$$ | $$\cdots$$ | $$s_{42}$$ | $$s_{43}$$ | $$s_{44}$$ | $$\cdots$$ | $$s_{85}$$ | $$s_{86}$$ | $$\cdots$$ | $$s_{126}$$ | $$\cdots$$ | 0 |
| Negative offset 43 SCS | <span style="background:#fff200">$$s_{0}$$</span> | $$s_{1}$$ | $$\cdots$$ | $$s_{42}$$ | $$s_{43}$$ | $$s_{44}$$ | $$\cdots$$ | $$s_{83}$$ | $$s_{84}$$ | $$s_{85}$$ | $$\cdots$$ | <span style="background:#9d9dff">$$s_{126}$$</span> | 0 | 0 | $$\cdots$$ | 0 | 0 | $$\cdots$$ | 0 | $$\cdots$$ | 0 |
{: .compact-table}

The table clearly shows that when the frequency offset is 41 subcarriers and the correlation is computed directly without frequency compensation, the signal is mistaken for $$N_{\text{ID}}^{(2)}=2$$, because 86 elements ($$s_0,\cdots,s_{85}$$) overlap with $$N_{\text{ID}}^{(2)}=2$$. When the frequency offset is $$-43$$ subcarriers, it is mistaken for $$N_{\text{ID}}^{(2)}=1$$, because 84 elements ($$s_{43},\cdots,s_{126}$$) overlap with $$N_{\text{ID}}^{(2)}=1$$.
