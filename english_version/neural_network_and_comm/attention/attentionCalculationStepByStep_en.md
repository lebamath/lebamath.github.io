---
layout: default
title: "Calculation Process of the Attention Mechanism"
lang: en
back_url: /index.html?lang=en
---
# Attention

This short article explains the calculation process of Attention (the attention mechanism) from a mathematical point of view. There are already countless articles and videos on how to understand the meaning of the attention mechanism, so this article does not cover that; it focuses on the concrete calculation process.

We will use a highly simplified two-layer attention model to explain the Attention mechanism from the point of view of inference (rather than training).

What is introduced here is the single-head case; multi-head attention will be introduced after the single-head case has been covered.

Suppose the prompt entered by the user is "bank rate is very".

The input of the first layer is the tokens of the prompt and of the text generated so far. The output of the first layer is sent to the second layer and serves as the input of the second layer. In this article each layer is simplified to contain only attention. This is for ease of demonstration, and the intermediate stages are omitted. In reality, between one layer and the next there are also the output matrix operation ($$\mathbf W_{\text o}$$), the residual connection, LayerNorm, the FFN and so on. This article leaves all of these out and directly uses the output of the first layer as the input of the second layer.

Each token is a vector. Following the mathematical convention for vectors, we assume here that it is a column vector, and that the number of elements in the vector is d (in real models, d may be of the order of several thousand).

Each layer has three matrices. These matrices are learned when the model is trained, and are used directly during inference. The three matrices are denoted by $$\mathbf{W}_{\text k}, \mathbf{W}_{\text v},\mathbf{W}_{\text q}$$. Each matrix has dimension $$d\times d$$, that is, it is a square matrix whose size corresponds to the length of the token vector.

In our example, the prompt contains four tokens, and each token is a column vector. We denote them by $$\mathbf{z}_{b}^{(1)},\mathbf{z}_{r}^{(1)},\mathbf{z}_{i}^{(1)},\mathbf{z}_{v}^{(1)}$$, where the subscripts are the first letters of the English words, used to distinguish the different tokens. The superscript (1) indicates that they belong to the first layer; the same convention applies below.

The structure of the whole calculation is shown in [Figure 1](#fig-attn-overview): the gray area at the bottom is the first layer, the gray area above it is the second layer, and at the very top is the output. Each column corresponds to one token. The red q, blue k and yellow v represent the Query, Key and Value vectors respectively, and the yellow curves show the Value vectors being aggregated, according to their weights, into the layer above. In the first layer, each word aggregates only itself and the words before it; the second layer (the last layer) only needs to compute the Query of the last word. Each of the steps below comes with a corresponding figure showing which part is computed in that step.

<a id="fig-attn-overview"></a>

![Figure 1](/img/NeuralNetwork/attentionCalculationStepByStep/fig00_overview.png)

*Figure 1: Overall structure of the two-layer single-head attention model (using bank rate is very to predict the next word high as an example)*

1\) The token of the first word, bank, is used with the first-layer matrix $$\mathbf{W}_{\text k}^{(1)}$$ to generate the corresponding Key vector:

$$
\mathbf{k}_{\text b}^{(1)} = \mathbf{W}_{\text k}^{(1)} \mathbf{z}_{b}^{(1)}
$$

At the same time, the first-layer matrix $$\mathbf{W}_{\text v}^{(1)}$$ is used to generate the corresponding Value vector:

$$
\mathbf{v}_{\text b}^{(1)} = \mathbf{W}_{\text v}^{(1)} \mathbf{z}_{b}^{(1)}
$$

The calculation of step 1 is shown in [Figure 2](#fig-attn-step1).

<a id="fig-attn-step1"></a>

![Figure 2](/img/NeuralNetwork/attentionCalculationStepByStep/fig01_step1.png)

*Figure 2: First layer: bank generates the Key vector $$\mathbf{k}_{\text b}^{(1)}$$ and the Value vector $$\mathbf{v}_{\text b}^{(1)}$$*

2\) Compute the information $$\mathbf{z}_{\text b}^{(2)}$$ that bank in the first layer sends to bank in the second layer:

First, use the matrix $$\mathbf{W}_{\text q}^{(1)}$$ to generate the Query vector of bank, $$\mathbf{q}_{\text b}^{(1)} =\mathbf{W}_{\text q}^{(1)} \mathbf{z}_{b}^{(1)}$$.

Then use the Query vector together with the Key vectors of this word, bank, and of the words before it to compute the weights. Since at this point there is only the word bank, and the later words have not yet been seen by the model, there is only one weight.

$$
c_{\text{bb}}=(\mathbf{q}_{\text b}^{(1)})^{\text T} \mathbf{k}_{\text b}^{(1)} / \sqrt{d}
$$

$$
\alpha_{\text{b,b}}^{(1)} = \operatorname*{softmax}( c_{\text{bb}} )
$$

Here d is the number of elements in the token vector.

Use this weight to compute the output $$\mathbf{z}_{\text b}^{(2)}$$:

$$
\mathbf{z}_{\text b}^{(2)} = \alpha_{\text{b,b}}^{(1)} \mathbf{v}_{\text b}^{(1)}
$$

This is equivalent to multiplying the value corresponding to the token bank (which is a vector) by a scaling coefficient $$\alpha_{\text{b,b}}^{(1)}$$ (which is a scalar).

The calculation of step 2 is shown in [Figure 3](#fig-attn-step2).

<a id="fig-attn-step2"></a>

![Figure 3](/img/NeuralNetwork/attentionCalculationStepByStep/fig02_step2.png)

*Figure 3: First layer: the Query of bank computes a weight only with its own Key, giving $$\mathbf{z}_{\text b}^{(2)}$$*

3\) The token of the second word, rate, is used with the first-layer matrix $$\mathbf{W}_{\text k}^{(1)}$$ to generate the corresponding Key vector:

$$
\mathbf{k}_{\text r}^{(1)} = \mathbf{W}_{\text k}^{(1)} \mathbf{z}_{r}^{(1)}
$$

At the same time, the first-layer matrix $$\mathbf{W}_{\text v}^{(1)}$$ is used to generate the corresponding Value vector:

$$
\mathbf{v}_{\text r}^{(1)} = \mathbf{W}_{\text v}^{(1)} \mathbf{z}_{r}^{(1)}
$$

The calculation of step 3 is shown in [Figure 4](#fig-attn-step3).

<a id="fig-attn-step3"></a>

![Figure 4](/img/NeuralNetwork/attentionCalculationStepByStep/fig03_step3.png)

*Figure 4: First layer: rate generates the Key vector $$\mathbf{k}_{\text r}^{(1)}$$ and the Value vector $$\mathbf{v}_{\text r}^{(1)}$$*

4\) Compute the information $$\mathbf{z}_{\text r}^{(2)}$$ that rate in the first layer sends to rate in the second layer:

First, use the matrix $$\mathbf{W}_{\text q}^{(1)}$$ to generate the Query vector of rate, $$\mathbf{q}_{\text r}^{(1)} =\mathbf{W}_{\text q}^{(1)} \mathbf{z}_{r}^{(1)}$$.

At this point the first word, bank, has already been processed and is known. Now there is also the second word, rate, so two weights need to be computed:

$$
\begin{aligned}
c_{\text{rb}}&=(\mathbf{q}_{\text r}^{(1)})^{\text T} \mathbf{k}_{\text b}^{(1)} / \sqrt{d} \\
c_{\text{rr}}&=(\mathbf{q}_{\text r}^{(1)})^{\text T} \mathbf{k}_{\text r}^{(1)} / \sqrt{d}
\end{aligned}
$$

$$
\alpha_{\text{r,b}}^{(1)}, \alpha_{\text{r,r}}^{(1)} = \operatorname*{softmax}( c_{\text{rb}},c_{\text{rr}} )
$$

Note in particular that the softmax function computes the proportionality coefficients jointly from the results of the two dot products. These coefficients sum to 1, that is, they are percentages.

Use these two weights to take the weighted sum of the two Value vectors, giving the output vector $$\mathbf{z}_{\text r}^{(2)}$$:

$$
\mathbf{z}_{\text r}^{(2)} = \alpha_{\text{r,b}}^{(1)} \mathbf{v}_{\text b}^{(1)} + \alpha_{\text{r,r}}^{(1)} \mathbf{v}_{\text r}^{(1)}
$$

The calculation of step 4 is shown in [Figure 5](#fig-attn-step4).

<a id="fig-attn-step4"></a>

![Figure 5](/img/NeuralNetwork/attentionCalculationStepByStep/fig04_step4.png)

*Figure 5: First layer: the Query of rate computes weights with the Keys of bank and rate, and the weighted sum gives $$\mathbf{z}_{\text r}^{(2)}$$*

5\) The token of the third word, is, is used with the first-layer matrix $$\mathbf{W}_{\text k}^{(1)}$$ to generate the corresponding Key vector:

$$
\mathbf{k}_{\text i}^{(1)} = \mathbf{W}_{\text k}^{(1)} \mathbf{z}_{i}^{(1)}
$$

At the same time, the first-layer matrix $$\mathbf{W}_{\text v}^{(1)}$$ is used to generate the corresponding Value vector:

$$
\mathbf{v}_{\text i}^{(1)} = \mathbf{W}_{\text v}^{(1)} \mathbf{z}_{i}^{(1)}
$$

The calculation of step 5 is shown in [Figure 6](#fig-attn-step5).

<a id="fig-attn-step5"></a>

![Figure 6](/img/NeuralNetwork/attentionCalculationStepByStep/fig05_step5.png)

*Figure 6: First layer: is generates the Key vector $$\mathbf{k}_{\text i}^{(1)}$$ and the Value vector $$\mathbf{v}_{\text i}^{(1)}$$*

6\) Compute the information $$\mathbf{z}_{\text i}^{(2)}$$ that is in the first layer sends to is in the second layer:

First, use the matrix $$\mathbf{W}_{\text q}^{(1)}$$ to generate the Query vector of is, $$\mathbf{q}_{\text i}^{(1)} =\mathbf{W}_{\text q}^{(1)} \mathbf{z}_{i}^{(1)}$$.

At this point the first word, bank, and the second word, rate, have already been processed and are known. Now there is also the third word, is, so three weights need to be computed:

$$
\begin{aligned}
c_{\text{ib}}&=(\mathbf{q}_{\text i}^{(1)})^{\text T} \mathbf{k}_{\text b}^{(1)} / \sqrt{d} \\
c_{\text{ir}}&=(\mathbf{q}_{\text i}^{(1)})^{\text T} \mathbf{k}_{\text r}^{(1)} / \sqrt{d} \\
c_{\text{ii}}&=(\mathbf{q}_{\text i}^{(1)})^{\text T} \mathbf{k}_{\text i}^{(1)} / \sqrt{d}
\end{aligned}
$$

$$
\alpha_{\text{i,b}}^{(1)}, \alpha_{\text{i,r}}^{(1)}, \alpha_{\text{i,i}}^{(1)} = \operatorname*{softmax}( c_{\text{ib}},c_{\text{ir}},c_{\text{ii}} )
$$

Use these three weights to take the weighted sum of the three Value vectors, giving the output vector $$\mathbf{z}_{\text i}^{(2)}$$:

$$
\mathbf{z}_{\text i}^{(2)} = \alpha_{\text{i,b}}^{(1)} \mathbf{v}_{\text b}^{(1)} + \alpha_{\text{i,r}}^{(1)} \mathbf{v}_{\text r}^{(1)} + \alpha_{\text{i,i}}^{(1)} \mathbf{v}_{\text i}^{(1)}
$$

The calculation of step 6 is shown in [Figure 7](#fig-attn-step6).

<a id="fig-attn-step6"></a>

![Figure 7](/img/NeuralNetwork/attentionCalculationStepByStep/fig06_step6.png)

*Figure 7: First layer: the Query of is computes weights with the Keys of the first three words, and the weighted sum gives $$\mathbf{z}_{\text i}^{(2)}$$*

7\) The token of the fourth word, very, is used with the first-layer matrix $$\mathbf{W}_{\text k}^{(1)}$$ to generate the corresponding Key vector:

$$
\mathbf{k}_{\text v}^{(1)} = \mathbf{W}_{\text k}^{(1)} \mathbf{z}_{v}^{(1)}
$$

At the same time, the first-layer matrix $$\mathbf{W}_{\text v}^{(1)}$$ is used to generate the corresponding Value vector:

$$
\mathbf{v}_{\text v}^{(1)} = \mathbf{W}_{\text v}^{(1)} \mathbf{z}_{v}^{(1)}
$$

The calculation of step 7 is shown in [Figure 8](#fig-attn-step7).

<a id="fig-attn-step7"></a>

![Figure 8](/img/NeuralNetwork/attentionCalculationStepByStep/fig07_step7.png)

*Figure 8: First layer: very generates the Key vector $$\mathbf{k}_{\text v}^{(1)}$$ and the Value vector $$\mathbf{v}_{\text v}^{(1)}$$*

8\) Compute the information $$\mathbf{z}_{\text v}^{(2)}$$ that very in the first layer sends to very in the second layer:

First, use the matrix $$\mathbf{W}_{\text q}^{(1)}$$ to generate the Query vector of very, $$\mathbf{q}_{\text v}^{(1)} =\mathbf{W}_{\text q}^{(1)} \mathbf{z}_{v}^{(1)}$$.

At this point the first word, bank, the second word, rate, and the third word, is, have already been processed and are known. Now there is also the fourth word, very, so four weights need to be computed:

$$
\begin{aligned}
c_{\text{vb}}&=(\mathbf{q}_{\text v}^{(1)})^{\text T} \mathbf{k}_{\text b}^{(1)} / \sqrt{d} \\
c_{\text{vr}}&=(\mathbf{q}_{\text v}^{(1)})^{\text T} \mathbf{k}_{\text r}^{(1)} / \sqrt{d} \\
c_{\text{vi}}&=(\mathbf{q}_{\text v}^{(1)})^{\text T} \mathbf{k}_{\text i}^{(1)} / \sqrt{d} \\
c_{\text{vv}}&=(\mathbf{q}_{\text v}^{(1)})^{\text T} \mathbf{k}_{\text v}^{(1)} / \sqrt{d}
\end{aligned}
$$

$$
\alpha_{\text{v,b}}^{(1)}, \alpha_{\text{v,r}}^{(1)}, \alpha_{\text{v,i}}^{(1)}, \alpha_{\text{v,v}}^{(1)} = \operatorname*{softmax}( c_{\text{vb}},c_{\text{vr}},c_{\text{vi}},c_{\text{vv}} )
$$

Use these four weights to take the weighted sum of the four Value vectors, giving the output vector $$\mathbf{z}_{\text v}^{(2)}$$:

$$
\mathbf{z}_{\text v}^{(2)} = \alpha_{\text{v,b}}^{(1)} \mathbf{v}_{\text b}^{(1)} + \alpha_{\text{v,r}}^{(1)} \mathbf{v}_{\text r}^{(1)} + \alpha_{\text{v,i}}^{(1)} \mathbf{v}_{\text i}^{(1)} + \alpha_{\text{v,v}}^{(1)} \mathbf{v}_{\text v}^{(1)}
$$

The calculation of step 8 is shown in [Figure 9](#fig-attn-step8).

<a id="fig-attn-step8"></a>

![Figure 9](/img/NeuralNetwork/attentionCalculationStepByStep/fig08_step8.png)

*Figure 9: First layer: the Query of very computes weights with the Keys of the first four words, and the weighted sum gives $$\mathbf{z}_{\text v}^{(2)}$$*

At this point the calculation of the first layer is complete, and the second layer has its corresponding input: 4 new vectors, namely $$\mathbf{z}_{\text b}^{(2)}, \mathbf{z}_{\text r}^{(2)}, \mathbf{z}_{\text i}^{(2)}, \mathbf{z}_{\text v}^{(2)}$$.

Because the second layer is the last layer (the last attention layer), there is no need to generate an output for every token. We only need to compute the output of the last token, which is used to predict the one word to be generated.

9\) Each token is used with the second-layer matrix $$\mathbf{W}_{\text k}^{(2)}$$ to generate the corresponding Key vector:

$$
\begin{aligned}
\mathbf{k}_{\text b}^{(2)} &= \mathbf{W}_{\text k}^{(2)} \mathbf{z}_{b}^{(2)} \\
\mathbf{k}_{\text r}^{(2)} &= \mathbf{W}_{\text k}^{(2)} \mathbf{z}_{r}^{(2)} \\
\mathbf{k}_{\text i}^{(2)} &= \mathbf{W}_{\text k}^{(2)} \mathbf{z}_{i}^{(2)} \\
\mathbf{k}_{\text v}^{(2)} &= \mathbf{W}_{\text k}^{(2)} \mathbf{z}_{v}^{(2)}
\end{aligned}
$$

The calculation of step 9 is shown in [Figure 10](#fig-attn-step9).

<a id="fig-attn-step9"></a>

![Figure 10](/img/NeuralNetwork/attentionCalculationStepByStep/fig09_step9.png)

*Figure 10: Second layer: each token uses $$\mathbf{W}_{\text k}^{(2)}$$ to generate its Key vector*

10\) Each token is used with the second-layer matrix $$\mathbf{W}_{\text v}^{(2)}$$ to generate the corresponding Value vector:

$$
\begin{aligned}
\mathbf{v}_{\text b}^{(2)} &= \mathbf{W}_{\text v}^{(2)} \mathbf{z}_{b}^{(2)} \\
\mathbf{v}_{\text r}^{(2)} &= \mathbf{W}_{\text v}^{(2)} \mathbf{z}_{r}^{(2)} \\
\mathbf{v}_{\text i}^{(2)} &= \mathbf{W}_{\text v}^{(2)} \mathbf{z}_{i}^{(2)} \\
\mathbf{v}_{\text v}^{(2)} &= \mathbf{W}_{\text v}^{(2)} \mathbf{z}_{v}^{(2)}
\end{aligned}
$$

The calculation of step 10 is shown in [Figure 11](#fig-attn-step10).

<a id="fig-attn-step10"></a>

![Figure 11](/img/NeuralNetwork/attentionCalculationStepByStep/fig10_step10.png)

*Figure 11: Second layer: each token uses $$\mathbf{W}_{\text v}^{(2)}$$ to generate its Value vector*

11\) Compute the output vector $$\mathbf{z}_{\text v}^{(3)}$$ of very in the second layer:

First, use the matrix $$\mathbf{W}_{\text q}^{(2)}$$ to generate the Query vector of very, $$\mathbf{q}_{\text v}^{(2)} =\mathbf{W}_{\text q}^{(2)} \mathbf{z}_{v}^{(2)}$$.

At this point we are processing the fourth word, very, so four weights need to be computed:

$$
\begin{aligned}
c_{\text{vb}}^{(2)}&=(\mathbf{q}_{\text v}^{(2)})^{\text T} \mathbf{k}_{\text b}^{(2)} / \sqrt{d} \\
c_{\text{vr}}^{(2)}&=(\mathbf{q}_{\text v}^{(2)})^{\text T} \mathbf{k}_{\text r}^{(2)} / \sqrt{d} \\
c_{\text{vi}}^{(2)}&=(\mathbf{q}_{\text v}^{(2)})^{\text T} \mathbf{k}_{\text i}^{(2)} / \sqrt{d} \\
c_{\text{vv}}^{(2)}&=(\mathbf{q}_{\text v}^{(2)})^{\text T} \mathbf{k}_{\text v}^{(2)} / \sqrt{d}
\end{aligned}
$$

$$
\alpha_{\text{v,b}}^{(2)}, \alpha_{\text{v,r}}^{(2)}, \alpha_{\text{v,i}}^{(2)}, \alpha_{\text{v,v}}^{(2)} = \operatorname*{softmax}( c_{\text{vb}}^{(2)},c_{\text{vr}}^{(2)},c_{\text{vi}}^{(2)},c_{\text{vv}}^{(2)} )
$$

Use these four weights to take the weighted sum of the four Value vectors, giving the output vector $$\mathbf{z}_{\text v}^{(3)}$$:

$$
\mathbf{z}_{\text v}^{(3)} = \alpha_{\text{v,b}}^{(2)} \mathbf{v}_{\text b}^{(2)} + \alpha_{\text{v,r}}^{(2)} \mathbf{v}_{\text r}^{(2)} + \alpha_{\text{v,i}}^{(2)} \mathbf{v}_{\text i}^{(2)} + \alpha_{\text{v,v}}^{(2)} \mathbf{v}_{\text v}^{(2)}
$$

The calculation of step 11 is shown in [Figure 12](#fig-attn-step11).

<a id="fig-attn-step11"></a>

![Figure 12](/img/NeuralNetwork/attentionCalculationStepByStep/fig11_step11.png)

*Figure 12: Second layer: the Query of very computes weights with all the Keys, and the weighted sum gives the output $$\mathbf{z}_{\text v}^{(3)}$$*

12\) We omit the other subsequent steps. Suppose this $$\mathbf{z}_{\text v}^{(3)}$$ is the final output vector. This vector is compared against the vocabulary (which may contain hundreds of thousands of words) to compute relevance coefficients. The few words with the highest relevance coefficients are identified, and one of them is chosen as the output according to probability. For example, the two words with the highest relevance coefficients might be low and high, and one word is chosen at random according to probability, for example high.

Now there are 5 words: bank rate is very high. The previous steps are repeated with these five words, only now there are 5 input word tokens, $$\mathbf{z}_{\text b}^{(1)},\mathbf{z}_{\text r}^{(1)},\mathbf{z}_{\text i}^{(1)},\mathbf{z}_{\text v}^{(1)},\mathbf{z}_{\text h}^{(1)}$$.

The calculation of step 12 is shown in [Figure 13](#fig-attn-step12).

<a id="fig-attn-step12"></a>

![Figure 13](/img/NeuralNetwork/attentionCalculationStepByStep/fig12_step12.png)

*Figure 13: $$\mathbf{z}_{\text v}^{(3)}$$ is compared against the vocabulary to select the next word, high*

What follows is basically a repetition of the previous steps, which are also listed here:

13\) The token of the first word, bank, is used with the first-layer matrix $$\mathbf{W}_{\text k}^{(1)}$$ to generate the corresponding Key vector:

$$
\mathbf{k}_{\text b}^{(1)} = \mathbf{W}_{\text k}^{(1)} \mathbf{z}_{b}^{(1)}
$$

At the same time, the first-layer matrix $$\mathbf{W}_{\text v}^{(1)}$$ is used to generate the corresponding Value vector:

$$
\mathbf{v}_{\text b}^{(1)} = \mathbf{W}_{\text v}^{(1)} \mathbf{z}_{b}^{(1)}
$$

The calculation of step 13 is shown in [Figure 14](#fig-attn-step13).

<a id="fig-attn-step13"></a>

![Figure 14](/img/NeuralNetwork/attentionCalculationStepByStep/fig13_step13.png)

*Figure 14: Second round, first layer: bank generates the Key vector and the Value vector*

14\) Compute the information $$\mathbf{z}_{\text b}^{(2)}$$ that bank in the first layer sends to bank in the second layer:

First, use the matrix $$\mathbf{W}_{\text q}^{(1)}$$ to generate the Query vector of bank, $$\mathbf{q}_{\text b}^{(1)} =\mathbf{W}_{\text q}^{(1)} \mathbf{z}_{b}^{(1)}$$.

Then use the Query vector together with the Key vectors of this word, bank, and of the words before it to compute the weights. Since at this point there is only the word bank, and the later words have not yet been seen by the model, there is only one weight.

$$
c_{\text{bb}}=(\mathbf{q}_{\text b}^{(1)})^{\text T} \mathbf{k}_{\text b}^{(1)} / \sqrt{d}
$$

$$
\alpha_{\text{b,b}}^{(1)} = \operatorname*{softmax}( c_{\text{bb}} )
$$

Here d is the number of elements in the token vector.

Use this weight to compute the output $$\mathbf{z}_{\text b}^{(2)}$$:

$$
\mathbf{z}_{\text b}^{(2)} = \alpha_{\text{b,b}}^{(1)} \mathbf{v}_{\text b}^{(1)}
$$

This is equivalent to multiplying the value corresponding to the token bank (which is a vector) by a scaling coefficient $$\alpha_{\text{b,b}}^{(1)}$$ (which is a scalar).

The calculation of step 14 is shown in [Figure 15](#fig-attn-step14).

<a id="fig-attn-step14"></a>

![Figure 15](/img/NeuralNetwork/attentionCalculationStepByStep/fig14_step14.png)

*Figure 15: Second round, first layer: the Query of bank computes a weight only with its own Key, giving $$\mathbf{z}_{\text b}^{(2)}$$*

15\) The token of the second word, rate, is used with the first-layer matrix $$\mathbf{W}_{\text k}^{(1)}$$ to generate the corresponding Key vector:

$$
\mathbf{k}_{\text r}^{(1)} = \mathbf{W}_{\text k}^{(1)} \mathbf{z}_{r}^{(1)}
$$

At the same time, the first-layer matrix $$\mathbf{W}_{\text v}^{(1)}$$ is used to generate the corresponding Value vector:

$$
\mathbf{v}_{\text r}^{(1)} = \mathbf{W}_{\text v}^{(1)} \mathbf{z}_{r}^{(1)}
$$

The calculation of step 15 is shown in [Figure 16](#fig-attn-step15).

<a id="fig-attn-step15"></a>

![Figure 16](/img/NeuralNetwork/attentionCalculationStepByStep/fig15_step15.png)

*Figure 16: Second round, first layer: rate generates the Key vector and the Value vector*

16\) Compute the information $$\mathbf{z}_{\text r}^{(2)}$$ that rate in the first layer sends to rate in the second layer:

First, use the matrix $$\mathbf{W}_{\text q}^{(1)}$$ to generate the Query vector of rate, $$\mathbf{q}_{\text r}^{(1)} =\mathbf{W}_{\text q}^{(1)} \mathbf{z}_{r}^{(1)}$$.

At this point the first word, bank, has already been processed and is known. Now there is also the second word, rate, so two weights need to be computed:

$$
\begin{aligned}
c_{\text{rb}}&=(\mathbf{q}_{\text r}^{(1)})^{\text T} \mathbf{k}_{\text b}^{(1)} / \sqrt{d} \\
c_{\text{rr}}&=(\mathbf{q}_{\text r}^{(1)})^{\text T} \mathbf{k}_{\text r}^{(1)} / \sqrt{d}
\end{aligned}
$$

$$
\alpha_{\text{r,b}}^{(1)}, \alpha_{\text{r,r}}^{(1)} = \operatorname*{softmax}( c_{\text{rb}},c_{\text{rr}} )
$$

Use these two weights to take the weighted sum of the two Value vectors, giving the output vector $$\mathbf{z}_{\text r}^{(2)}$$:

$$
\mathbf{z}_{\text r}^{(2)} = \alpha_{\text{r,b}}^{(1)} \mathbf{v}_{\text b}^{(1)} + \alpha_{\text{r,r}}^{(1)} \mathbf{v}_{\text r}^{(1)}
$$

The calculation of step 16 is shown in [Figure 17](#fig-attn-step16).

<a id="fig-attn-step16"></a>

![Figure 17](/img/NeuralNetwork/attentionCalculationStepByStep/fig16_step16.png)

*Figure 17: Second round, first layer: the Query of rate computes weights with the Keys of bank and rate, giving $$\mathbf{z}_{\text r}^{(2)}$$*

17\) The token of the third word, is, is used with the first-layer matrix $$\mathbf{W}_{\text k}^{(1)}$$ to generate the corresponding Key vector:

$$
\mathbf{k}_{\text i}^{(1)} = \mathbf{W}_{\text k}^{(1)} \mathbf{z}_{i}^{(1)}
$$

At the same time, the first-layer matrix $$\mathbf{W}_{\text v}^{(1)}$$ is used to generate the corresponding Value vector:

$$
\mathbf{v}_{\text i}^{(1)} = \mathbf{W}_{\text v}^{(1)} \mathbf{z}_{i}^{(1)}
$$

The calculation of step 17 is shown in [Figure 18](#fig-attn-step17).

<a id="fig-attn-step17"></a>

![Figure 18](/img/NeuralNetwork/attentionCalculationStepByStep/fig17_step17.png)

*Figure 18: Second round, first layer: is generates the Key vector and the Value vector*

18\) Compute the information $$\mathbf{z}_{\text i}^{(2)}$$ that is in the first layer sends to is in the second layer:

First, use the matrix $$\mathbf{W}_{\text q}^{(1)}$$ to generate the Query vector of is, $$\mathbf{q}_{\text i}^{(1)} =\mathbf{W}_{\text q}^{(1)} \mathbf{z}_{i}^{(1)}$$.

At this point the first word, bank, and the second word, rate, have already been processed and are known. Now there is also the third word, is, so three weights need to be computed:

$$
\begin{aligned}
c_{\text{ib}}&=(\mathbf{q}_{\text i}^{(1)})^{\text T} \mathbf{k}_{\text b}^{(1)} / \sqrt{d} \\
c_{\text{ir}}&=(\mathbf{q}_{\text i}^{(1)})^{\text T} \mathbf{k}_{\text r}^{(1)} / \sqrt{d} \\
c_{\text{ii}}&=(\mathbf{q}_{\text i}^{(1)})^{\text T} \mathbf{k}_{\text i}^{(1)} / \sqrt{d}
\end{aligned}
$$

$$
\alpha_{\text{i,b}}^{(1)}, \alpha_{\text{i,r}}^{(1)}, \alpha_{\text{i,i}}^{(1)} = \operatorname*{softmax}( c_{\text{ib}},c_{\text{ir}},c_{\text{ii}} )
$$

Use these three weights to take the weighted sum of the three Value vectors, giving the output vector $$\mathbf{z}_{\text i}^{(2)}$$:

$$
\mathbf{z}_{\text i}^{(2)} = \alpha_{\text{i,b}}^{(1)} \mathbf{v}_{\text b}^{(1)} + \alpha_{\text{i,r}}^{(1)} \mathbf{v}_{\text r}^{(1)} + \alpha_{\text{i,i}}^{(1)} \mathbf{v}_{\text i}^{(1)}
$$

The calculation of step 18 is shown in [Figure 19](#fig-attn-step18).

<a id="fig-attn-step18"></a>

![Figure 19](/img/NeuralNetwork/attentionCalculationStepByStep/fig18_step18.png)

*Figure 19: Second round, first layer: the Query of is computes weights with the Keys of the first three words, giving $$\mathbf{z}_{\text i}^{(2)}$$*

19\) The token of the fourth word, very, is used with the first-layer matrix $$\mathbf{W}_{\text k}^{(1)}$$ to generate the corresponding Key vector:

$$
\mathbf{k}_{\text v}^{(1)} = \mathbf{W}_{\text k}^{(1)} \mathbf{z}_{v}^{(1)}
$$

At the same time, the first-layer matrix $$\mathbf{W}_{\text v}^{(1)}$$ is used to generate the corresponding Value vector:

$$
\mathbf{v}_{\text v}^{(1)} = \mathbf{W}_{\text v}^{(1)} \mathbf{z}_{v}^{(1)}
$$

The calculation of step 19 is shown in [Figure 20](#fig-attn-step19).

<a id="fig-attn-step19"></a>

![Figure 20](/img/NeuralNetwork/attentionCalculationStepByStep/fig19_step19.png)

*Figure 20: Second round, first layer: very generates the Key vector and the Value vector*

20\) Compute the information $$\mathbf{z}_{\text v}^{(2)}$$ that very in the first layer sends to very in the second layer:

First, use the matrix $$\mathbf{W}_{\text q}^{(1)}$$ to generate the Query vector of very, $$\mathbf{q}_{\text v}^{(1)} =\mathbf{W}_{\text q}^{(1)} \mathbf{z}_{v}^{(1)}$$.

At this point the first word, bank, the second word, rate, and the third word, is, have already been processed and are known. Now there is also the fourth word, very, so four weights need to be computed:

$$
\begin{aligned}
c_{\text{vb}}&=(\mathbf{q}_{\text v}^{(1)})^{\text T} \mathbf{k}_{\text b}^{(1)} / \sqrt{d} \\
c_{\text{vr}}&=(\mathbf{q}_{\text v}^{(1)})^{\text T} \mathbf{k}_{\text r}^{(1)} / \sqrt{d} \\
c_{\text{vi}}&=(\mathbf{q}_{\text v}^{(1)})^{\text T} \mathbf{k}_{\text i}^{(1)} / \sqrt{d} \\
c_{\text{vv}}&=(\mathbf{q}_{\text v}^{(1)})^{\text T} \mathbf{k}_{\text v}^{(1)} / \sqrt{d}
\end{aligned}
$$

$$
\alpha_{\text{v,b}}^{(1)}, \alpha_{\text{v,r}}^{(1)}, \alpha_{\text{v,i}}^{(1)}, \alpha_{\text{v,v}}^{(1)} = \operatorname*{softmax}( c_{\text{vb}},c_{\text{vr}},c_{\text{vi}},c_{\text{vv}} )
$$

Use these four weights to take the weighted sum of the four Value vectors, giving the output vector $$\mathbf{z}_{\text v}^{(2)}$$:

$$
\mathbf{z}_{\text v}^{(2)} = \alpha_{\text{v,b}}^{(1)} \mathbf{v}_{\text b}^{(1)} + \alpha_{\text{v,r}}^{(1)} \mathbf{v}_{\text r}^{(1)} + \alpha_{\text{v,i}}^{(1)} \mathbf{v}_{\text i}^{(1)} + \alpha_{\text{v,v}}^{(1)} \mathbf{v}_{\text v}^{(1)}
$$

The calculation of step 20 is shown in [Figure 21](#fig-attn-step20).

<a id="fig-attn-step20"></a>

![Figure 21](/img/NeuralNetwork/attentionCalculationStepByStep/fig20_step20.png)

*Figure 21: Second round, first layer: the Query of very computes weights with the Keys of the first four words, giving $$\mathbf{z}_{\text v}^{(2)}$$*

21\) The token of the fifth word, high, is used with the first-layer matrix $$\mathbf{W}_{\text k}^{(1)}$$ to generate the corresponding Key vector:

$$
\mathbf{k}_{\text h}^{(1)} = \mathbf{W}_{\text k}^{(1)} \mathbf{z}_{h}^{(1)}
$$

At the same time, the first-layer matrix $$\mathbf{W}_{\text v}^{(1)}$$ is used to generate the corresponding Value vector:

$$
\mathbf{v}_{\text h}^{(1)} = \mathbf{W}_{\text v}^{(1)} \mathbf{z}_{h}^{(1)}
$$

The calculation of step 21 is shown in [Figure 22](#fig-attn-step21).

<a id="fig-attn-step21"></a>

![Figure 22](/img/NeuralNetwork/attentionCalculationStepByStep/fig21_step21.png)

*Figure 22: Second round, first layer: the new word high generates the Key vector $$\mathbf{k}_{\text h}^{(1)}$$ and the Value vector $$\mathbf{v}_{\text h}^{(1)}$$*

22\) Compute the information $$\mathbf{z}_{\text h}^{(2)}$$ that high in the first layer sends to high in the second layer:

First, use the matrix $$\mathbf{W}_{\text q}^{(1)}$$ to generate the Query vector of high, $$\mathbf{q}_{\text h}^{(1)} =\mathbf{W}_{\text q}^{(1)} \mathbf{z}_{h}^{(1)}$$.

At this point the first word, bank, the second word, rate, the third word, is, and the fourth word, very, have already been processed and are known. Now there is also the 5th word, high, so 5 weights need to be computed:

$$
\begin{aligned}
c_{\text{hb}}&=(\mathbf{q}_{\text h}^{(1)})^{\text T} \mathbf{k}_{\text b}^{(1)} / \sqrt{d} \\
c_{\text{hr}}&=(\mathbf{q}_{\text h}^{(1)})^{\text T} \mathbf{k}_{\text r}^{(1)} / \sqrt{d} \\
c_{\text{hi}}&=(\mathbf{q}_{\text h}^{(1)})^{\text T} \mathbf{k}_{\text i}^{(1)} / \sqrt{d} \\
c_{\text{hv}}&=(\mathbf{q}_{\text h}^{(1)})^{\text T} \mathbf{k}_{\text v}^{(1)} / \sqrt{d} \\
c_{\text{hh}}&=(\mathbf{q}_{\text h}^{(1)})^{\text T} \mathbf{k}_{\text h}^{(1)} / \sqrt{d}
\end{aligned}
$$

$$
\alpha_{\text{h,b}}^{(1)}, \alpha_{\text{h,r}}^{(1)}, \alpha_{\text{h,i}}^{(1)}, \alpha_{\text{h,v}}^{(1)}, \alpha_{\text{h,h}}^{(1)} = \operatorname*{softmax}( c_{\text{hb}},c_{\text{hr}},c_{\text{hi}},c_{\text{hv}},c_{\text{hh}} )
$$

Use these 5 weights to take the weighted sum of the 5 Value vectors, giving the output vector $$\mathbf{z}_{\text h}^{(2)}$$:

$$
\mathbf{z}_{\text h}^{(2)} = \alpha_{\text{h,b}}^{(1)} \mathbf{v}_{\text b}^{(1)} + \alpha_{\text{h,r}}^{(1)} \mathbf{v}_{\text r}^{(1)} + \alpha_{\text{h,i}}^{(1)} \mathbf{v}_{\text i}^{(1)} + \alpha_{\text{h,v}}^{(1)} \mathbf{v}_{\text v}^{(1)} + \alpha_{\text{h,h}}^{(1)} \mathbf{v}_{\text h}^{(1)}
$$

The calculation of step 22 is shown in [Figure 23](#fig-attn-step22).

<a id="fig-attn-step22"></a>

![Figure 23](/img/NeuralNetwork/attentionCalculationStepByStep/fig22_step22.png)

*Figure 23: Second round, first layer: the Query of high computes weights with the Keys of all 5 words, and the weighted sum gives $$\mathbf{z}_{\text h}^{(2)}$$*

At this point the calculation of the first layer is complete, and the second layer has its corresponding input: 5 new vectors, namely

$$
\mathbf{z}_{\text b}^{(2)},\mathbf{z}_{\text r}^{(2)},\mathbf{z}_{\text i}^{(2)},\mathbf{z}_{\text v}^{(2)},\mathbf{z}_{\text h}^{(2)}
$$

Because the second layer is the last layer (the last attention layer), there is no need to generate an output for every token. We only need to compute the output of the last token, which is used to predict the one word to be generated.

23\) Each token is used with the second-layer matrix $$\mathbf{W}_{\text k}^{(2)}$$ to generate the corresponding Key vector:

$$
\begin{aligned}
\mathbf{k}_{\text b}^{(2)} &= \mathbf{W}_{\text k}^{(2)} \mathbf{z}_{b}^{(2)} \\
\mathbf{k}_{\text r}^{(2)} &= \mathbf{W}_{\text k}^{(2)} \mathbf{z}_{r}^{(2)} \\
\mathbf{k}_{\text i}^{(2)} &= \mathbf{W}_{\text k}^{(2)} \mathbf{z}_{i}^{(2)} \\
\mathbf{k}_{\text v}^{(2)} &= \mathbf{W}_{\text k}^{(2)} \mathbf{z}_{v}^{(2)} \\
\mathbf{k}_{\text h}^{(2)} &= \mathbf{W}_{\text k}^{(2)} \mathbf{z}_{h}^{(2)}
\end{aligned}
$$

The calculation of step 23 is shown in [Figure 24](#fig-attn-step23).

<a id="fig-attn-step23"></a>

![Figure 24](/img/NeuralNetwork/attentionCalculationStepByStep/fig23_step23.png)

*Figure 24: Second round, second layer: each token uses $$\mathbf{W}_{\text k}^{(2)}$$ to generate its Key vector*

24\) Each token is used with the second-layer matrix $$\mathbf{W}_{\text v}^{(2)}$$ to generate the corresponding Value vector:

$$
\begin{aligned}
\mathbf{v}_{\text b}^{(2)} &= \mathbf{W}_{\text v}^{(2)} \mathbf{z}_{b}^{(2)} \\
\mathbf{v}_{\text r}^{(2)} &= \mathbf{W}_{\text v}^{(2)} \mathbf{z}_{r}^{(2)} \\
\mathbf{v}_{\text i}^{(2)} &= \mathbf{W}_{\text v}^{(2)} \mathbf{z}_{i}^{(2)} \\
\mathbf{v}_{\text v}^{(2)} &= \mathbf{W}_{\text v}^{(2)} \mathbf{z}_{v}^{(2)} \\
\mathbf{v}_{\text h}^{(2)} &= \mathbf{W}_{\text v}^{(2)} \mathbf{z}_{h}^{(2)}
\end{aligned}
$$

The calculation of step 24 is shown in [Figure 25](#fig-attn-step24).

<a id="fig-attn-step24"></a>

![Figure 25](/img/NeuralNetwork/attentionCalculationStepByStep/fig24_step24.png)

*Figure 25: Second round, second layer: each token uses $$\mathbf{W}_{\text v}^{(2)}$$ to generate its Value vector*

25\) Compute the output vector $$\mathbf{z}_{\text h}^{(3)}$$ of high in the second layer:

First, use the matrix $$\mathbf{W}_{\text q}^{(2)}$$ to generate the Query vector of high, $$\mathbf{q}_{\text h}^{(2)} =\mathbf{W}_{\text q}^{(2)} \mathbf{z}_{h}^{(2)}$$.

At this point we are processing the 5th word, high, so 5 weights need to be computed:

$$
\begin{aligned}
c_{\text{hb}}^{(2)}&=(\mathbf{q}_{\text h}^{(2)})^{\text T} \mathbf{k}_{\text b}^{(2)} / \sqrt{d} \\
c_{\text{hr}}^{(2)}&=(\mathbf{q}_{\text h}^{(2)})^{\text T} \mathbf{k}_{\text r}^{(2)} / \sqrt{d} \\
c_{\text{hi}}^{(2)}&=(\mathbf{q}_{\text h}^{(2)})^{\text T} \mathbf{k}_{\text i}^{(2)} / \sqrt{d} \\
c_{\text{hv}}^{(2)}&=(\mathbf{q}_{\text h}^{(2)})^{\text T} \mathbf{k}_{\text v}^{(2)} / \sqrt{d} \\
c_{\text{hh}}^{(2)}&=(\mathbf{q}_{\text h}^{(2)})^{\text T} \mathbf{k}_{\text h}^{(2)} / \sqrt{d}
\end{aligned}
$$

$$
\alpha_{\text{h,b}}^{(2)}, \alpha_{\text{h,r}}^{(2)}, \alpha_{\text{h,i}}^{(2)}, \alpha_{\text{h,v}}^{(2)}, \alpha_{\text{h,h}}^{(2)} = \operatorname*{softmax}( c_{\text{hb}}^{(2)},c_{\text{hr}}^{(2)},c_{\text{hi}}^{(2)},c_{\text{hv}}^{(2)},c_{\text{hh}}^{(2)} )
$$

Use these 5 weights to take the weighted sum of the 5 Value vectors, giving the output vector $$\mathbf{z}_{\text h}^{(3)}$$:

$$
\mathbf{z}_{\text h}^{(3)} = \alpha_{\text{h,b}}^{(2)} \mathbf{v}_{\text b}^{(2)} + \alpha_{\text{h,r}}^{(2)} \mathbf{v}_{\text r}^{(2)} + \alpha_{\text{h,i}}^{(2)} \mathbf{v}_{\text i}^{(2)} + \alpha_{\text{h,v}}^{(2)} \mathbf{v}_{\text v}^{(2)} + \alpha_{\text{h,h}}^{(2)} \mathbf{v}_{\text h}^{(2)}
$$

The calculation of step 25 is shown in [Figure 26](#fig-attn-step25).

<a id="fig-attn-step25"></a>

![Figure 26](/img/NeuralNetwork/attentionCalculationStepByStep/fig25_step25.png)

*Figure 26: Second round, second layer: the Query of high computes weights with all the Keys, and the weighted sum gives the output $$\mathbf{z}_{\text h}^{(3)}$$*

26\) We omit the other subsequent steps. Suppose this $$\mathbf{z}_{\text h}^{(3)}$$ is the final output vector. This vector is compared against the vocabulary (which may contain hundreds of thousands of words) to compute relevance coefficients. The few words with the highest relevance coefficients are identified, and one of them is chosen at random according to probability as the output. For example, the two words with the highest relevance coefficients might be now and today, and one word is chosen at random according to probability, for example today.

Now there are 6 words: bank rate is very high today. The previous steps are repeated with these 6 words, only now there are 6 input word tokens, $$\mathbf{z}_{\text b}^{(1)},\mathbf{z}_{\text r}^{(1)},\mathbf{z}_{\text i}^{(1)},\mathbf{z}_{\text v}^{(1)},\mathbf{z}_{\text h}^{(1)},\mathbf{z}_{\text t}^{(1)}$$.

The calculation of step 26 is shown in [Figure 27](#fig-attn-step26).

<a id="fig-attn-step26"></a>

![Figure 27](/img/NeuralNetwork/attentionCalculationStepByStep/fig26_step26.png)

*Figure 27: $$\mathbf{z}_{\text h}^{(3)}$$ is compared against the vocabulary to select the next word, today*

The above is how the attention mechanism works. Many intermediate stages, such as normalization, have been omitted here.
