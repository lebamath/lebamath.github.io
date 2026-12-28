---
layout: default
title: "Some Digital Signal Processing Basics Related to PSS Detection"
back_url: /index.html?lang=en
lang: en
---
# Some Digital Signal Processing Basics Related to PSS Detection

1\) Convolving two signals in the time domain gives a time-domain result which, seen from the frequency domain, has a spectrum equal to the product of the spectra of the two signals.

A signal $$x(t)$$ passing through the convolution with $$h(t)$$ is expressed mathematically as:

$$
y(t)=\int_{-\infty}^{\infty}x(\tau)\,h(t-\tau)\,d\tau
$$

Then the relationship in the frequency domain among these three signals, the input signal $$x(t)$$, the system signal $$h(t)$$ and the resulting signal $$y(t)$$, is a simple product:

$$
Y(\omega)=X(\omega)\,H(\omega)
\tag{1}
$$

2\) If two signals are correlated in the time domain, the correlation is defined as follows (this definition applies only to real signals and must be corrected for complex signals; the corrected definition is given later, based on the result of the derivation):

$$
y(t)=\int_{-\infty}^{\infty}x(t+\tau)\,h(\tau)\,d\tau
\tag{2}
$$

The derivation is as follows:

a) Definition of the Fourier transform:

$$
Y(\omega)=\int_{-\infty}^{\infty}y(t)\,e^{-j\omega t}\,dt
$$

b) Substitute $$y(t)$$:

$$
Y(\omega)=\int_{-\infty}^{\infty}\left[\int_{-\infty}^{\infty}x(t+\tau)\,h(\tau)\,d\tau\right]e^{-j\omega t}\,dt
$$

c) Swap the order of integration (valid when $$x,h$$ are absolutely integrable):

$$
Y(\omega)=\int_{-\infty}^{\infty}h(\tau)\left[\int_{-\infty}^{\infty}x(t+\tau)\,e^{-j\omega t}\,dt\right]d\tau
$$

d) Change the variable of the inner integral: let $$u=t+\tau$$, so that $$t=u-\tau$$ and $$dt=du$$:

$$
\int_{-\infty}^{\infty}x(t+\tau)\,e^{-j\omega t}\,dt=\int_{-\infty}^{\infty}x(u)\,e^{-j\omega(u-\tau)}\,du
$$

e) Use the exponential identity $$e^{-j\omega(u-\tau)}=e^{-j\omega u}\,e^{j\omega\tau}$$ and take out the term that does not depend on $$u$$:

$$
\int_{-\infty}^{\infty}x(u)\,e^{-j\omega(u-\tau)}\,du=e^{j\omega\tau}\int_{-\infty}^{\infty}x(u)\,e^{-j\omega u}\,du=e^{j\omega\tau}X(\omega)
$$

f) Substitute back into step c). Since $$X(\omega)$$ does not depend on $$\tau$$, it can be taken out of the integral:

$$
Y(\omega)=X(\omega)\int_{-\infty}^{\infty}h(\tau)\,e^{j\omega\tau}\,d\tau
\tag{3}
$$

Because $$\int_{-\infty}^{\infty}h(\tau)\,e^{j\omega\tau}\,d\tau$$ in equation (3) above is not the Fourier transform of $$h(t)$$, we cannot yet obtain a result similar to equation (1) for the convolution case.

Therefore, the definition of correlation, equation (2), needs to be modified by taking the complex conjugate of the second signal:

$$
y(t)=\int_{-\infty}^{\infty}x(t+\tau)\,h^*(\tau)\,d\tau
\tag{4}
$$

Equation (3) in step f) then becomes:

$$
\begin{aligned}
Y(\omega)&=X(\omega)\int_{-\infty}^{\infty}h^*(\tau)\,e^{j\omega\tau}\,d\tau \\
&=X(\omega)\left (\int_{-\infty}^{\infty}h(\tau)\,e^{-j\omega\tau}\,d\tau \right )^* \\
&= X(\omega) H^*(\omega)
\end{aligned}
$$

So, for the correlation operation, we obtain the following relations:

$$
\begin{aligned}
&y(t)=\int_{-\infty}^{\infty}x(t+\tau)\,h^*(\tau)\,d\tau \\
&Y(\omega)= X(\omega) H^*(\omega)
\end{aligned}
$$

Let $$t = 0$$. Then:

$$
y(0)=\int_{-\infty}^{\infty}x(\tau)\,h^*(\tau)\,d\tau
\tag{5}
$$

Moreover, taking the inverse Fourier transform of $$Y(\omega)$$ gives:

$$
y(t) = \frac{1}{2\pi} \int_{-\infty}^{\infty} Y(\omega) e^{j\omega t} d \omega
= \frac{1}{2\pi} \int_{-\infty}^{\infty} X(\omega) H^*(\omega) e^{j\omega t} d \omega
$$

Similarly, let $$t = 0$$. Then:

$$
y(0) = \frac{1}{2\pi} \int_{-\infty}^{\infty} Y(\omega) e^{j\omega \times 0} d \omega = \frac{1}{2\pi} \int_{-\infty}^{\infty} X(\omega) H^*(\omega) d \omega
\tag{6}
$$

Combining equations (5) and (6) gives the identity:

$$
\int_{-\infty}^{\infty}x(\tau)\,h^*(\tau)\,d\tau = \frac{1}{2\pi} \int_{-\infty}^{\infty} X(\omega) H^*(\omega) d \omega
$$

The same holds for discrete signals, except that the integrals become sums (where $$N$$ is the signal length, and $$X(k)$$ and $$H(k)$$ are the $$N$$-point DFTs of $$x(n)$$ and $$h(n)$$, respectively):

$$
\sum_{n=0}^{N-1} x(n)\,h^*(n) = \frac{1}{N} \sum_{k=0}^{N-1} X(k) H^*(k)
$$

This identity is the general form of Parseval's theorem.
