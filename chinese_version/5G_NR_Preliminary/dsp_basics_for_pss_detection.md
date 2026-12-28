---
layout: default
title: "与 PSS 检测相关的几个数字信号处理的知识"
back_url: /index.html?lang=zh
---
# 与 PSS 检测相关的几个数字信号处理的知识

1\) 两个信号在时域卷积运算，得到的时域结果，如果从频域来看，得到的结果的频谱等于两个信号频谱的乘积。

一个信号 $$x(t)$$ 经过 $$h(t)$$ 的卷积作用，数学表示为：

$$
y(t)=\int_{-\infty}^{\infty}x(\tau)\,h(t-\tau)\,d\tau
$$

那么，这三个信号：输入信号 $$x(t)$$，系统信号 $$h(t)$$ 和结果信号 $$y(t)$$，在频域上的关系则是简单的乘积：

$$
Y(\omega)=X(\omega)\,H(\omega)
\tag{1}
$$

2\) 如果两个信号在时域做相关运算，其定义如下（这个定义只适用于实信号，对复信号需要修正，后面会根据推导结果给出修正后的定义）：

$$
y(t)=\int_{-\infty}^{\infty}x(t+\tau)\,h(\tau)\,d\tau
\tag{2}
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
\tag{3}
$$

由于上面公式 (3) 中的 $$\int_{-\infty}^{\infty}h(\tau)\,e^{j\omega\tau}\,d\tau$$ 并不是 $$h(t)$$ 的傅里叶变换，因此，还不能得出类似于卷积情况下公式 (1) 的结果。

因此，需要对做相关运算的定义公式(2)做一个修改，对第二个信号取共轭：

$$
y(t)=\int_{-\infty}^{\infty}x(t+\tau)\,h^*(\tau)\,d\tau
\tag{4}
$$

那么第 f) 步的公式 (3) 就变成：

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
\tag{5}
$$

而且，若对 $$Y(\omega)$$ 做傅里叶反变换，得到：

$$
y(t) = \frac{1}{2\pi} \int_{-\infty}^{\infty} Y(\omega) e^{j\omega t} d \omega
= \frac{1}{2\pi} \int_{-\infty}^{\infty} X(\omega) H^*(\omega) e^{j\omega t} d \omega
$$

同样，令 $$t = 0$$，则：

$$
y(0) = \frac{1}{2\pi} \int_{-\infty}^{\infty} Y(\omega) e^{j\omega \times 0} d \omega = \frac{1}{2\pi} \int_{-\infty}^{\infty} X(\omega) H^*(\omega) d \omega
\tag{6}
$$

综合公式 (5) 和 (6)，得到等式：

$$
\int_{-\infty}^{\infty}x(\tau)\,h^*(\tau)\,d\tau = \frac{1}{2\pi} \int_{-\infty}^{\infty} X(\omega) H^*(\omega) d \omega
$$

对于离散信号，也是一样的，只是积分变成求和（其中 $$N$$ 是信号长度，$$X(k)$$、$$H(k)$$ 分别是 $$x(n)$$、$$h(n)$$ 的 $$N$$ 点 DFT）：

$$
\sum_{n=0}^{N-1} x(n)\,h^*(n) = \frac{1}{N} \sum_{k=0}^{N-1} X(k) H^*(k)
$$

这个等式就是帕塞瓦尔（Parseval）定理的一般形式。
