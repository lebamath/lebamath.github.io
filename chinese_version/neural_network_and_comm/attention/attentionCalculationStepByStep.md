---
layout: default
title: "注意力机制的计算过程"
back_url: /index.html?lang=zh
---
# Attention

这个小文章，从数学的角度来解释一下 Attention(注意力机制) 的计算过程。关于如何理解注意力机制的含义，已经有海量的文章和视频来讲解，本文就不涉及这些方面，而是侧重于具体的计算过程。

我们将使用一个非常简化的两层的注意力模型,从推理(而非训练)的角度来解释 Attention 机制。

这里介绍一下单头(Single Head)的，多头(Multi-head)将在讲完单头后来介绍。

假设用户输入的 prompt 是 "bank rate is very".

第一层的输入是 prompt 和已经生成的文字的 token，第一层的输出，送到第二层，作为第二层的输入。本文把每层简化成只有注意力,这是为了演示的方便，省略了中间环节，实际上层与层之间还要经过输出矩阵的操作($$\mathbf W_{\text o}$$)，残差，LayerNorm和 FFN 等，本文都先略去，直接把第一层的输出作为第二层的输入。

每个 Token 都是一个向量，按照数学中对向量的惯例，这里假定是列向量，向量中元素的个数假定是 d （实际模型中,d 可能是几千的数量级）。

每一层有三个矩阵，这些矩阵是在模型训练的时候训练好，在 Inference 的时候是直接使用的。三个矩阵用 $$\mathbf{W}_{\text k}, \mathbf{W}_{\text v},\mathbf{W}_{\text q}$$ 来表示。每个矩阵的维度都是 $$d\times d$$ 的，也就是 对应Token 向量长度的一个方阵。

在我们这个例子中，prompt 含有四个 Token,每个 Token 都是一个列向量，我们分别记为 $$\mathbf{z}_{b}^{(1)},\mathbf{z}_{r}^{(1)},\mathbf{z}_{i}^{(1)},\mathbf{z}_{v}^{(1)}$$，其中的下标是各个英语字符的首字母，来代表不同的 Token. 其中上角标 (1)表示是第一层的，下同。

整个计算过程的结构如[图 1](#fig-attn-overview) 所示：下方灰色区域是第一层，上方灰色区域是第二层，最上方是输出。每一列对应一个 Token，红色的 q、蓝色的 k、黄色的 v 分别表示 Query、Key、Value 向量，黄色曲线表示 Value 向量按权重汇总到上一层。第一层中每个词只汇总自己和前面的词；第二层（最后一层）只需要计算最后一个词的 Query。下面的每一步都配有一张对应的图，展示该步骤计算的是哪一部分。

<a id="fig-attn-overview"></a>

![图 1](/img/NeuralNetwork/attentionCalculationStepByStep/fig00_overview.png)

*图 1：两层单头注意力模型的整体结构示意（以 bank rate is very 预测下一个词 high 为例）*

1\) 第一个词 bank 的 Token 用第一层的矩阵$$\mathbf{W}_{\text k}^{(1)}$$生成对应的 Key 向量：

$$
\mathbf{k}_{\text b}^{(1)} = \mathbf{W}_{\text k}^{(1)} \mathbf{z}_{b}^{(1)}
$$

同时用第一层的矩阵$$\mathbf{W}_{\text v}^{(1)}$$生成对应的 Value 向量：

$$
\mathbf{v}_{\text b}^{(1)} = \mathbf{W}_{\text v}^{(1)} \mathbf{z}_{b}^{(1)}
$$

第 1 步的计算过程如[图 2](#fig-attn-step1) 所示。

<a id="fig-attn-step1"></a>

![图 2](/img/NeuralNetwork/attentionCalculationStepByStep/fig01_step1.png)

*图 2：第一层：bank 生成 Key 向量 $$\mathbf{k}_{\text b}^{(1)}$$ 和 Value 向量 $$\mathbf{v}_{\text b}^{(1)}$$*

2\) 计算第一层 的 bank 发给第二层 bank 的信息 $$\mathbf{z}_{\text b}^{(2)}$$:

先用矩阵 $$\mathbf{W}_{\text q}^{(1)}$$ 生成 bank 的 Query 向量 $$\mathbf{q}_{\text b}^{(1)} =\mathbf{W}_{\text q}^{(1)} \mathbf{z}_{b}^{(1)}$$.

再用 Query 向量与在这个词 bank 以及之前的词的 Key 向量计算权重信息，因为目前只有 bank 这个词，后面的词还没有被模型看到，所以只有一个权重信息。

$$
c_{\text{bb}}=(\mathbf{q}_{\text b}^{(1)})^{\text T} \mathbf{k}_{\text b}^{(1)} / \sqrt{d}
$$

$$
\alpha_{\text{b,b}}^{(1)} = \operatorname*{softmax}( c_{\text{bb}} )
$$

其中 d 是 Token 向量中元素的个数。

用这个权重信息来计算输出的 $$\mathbf{z}_{\text b}^{(2)}$$:

$$
\mathbf{z}_{\text b}^{(2)} = \alpha_{\text{b,b}}^{(1)} \mathbf{v}_{\text b}^{(1)}
$$

相当于用 bank 这个 Token 对应的 value(这是一个向量)乘以一个缩放系数 $$\alpha_{\text{b,b}}^{(1)}$$(这是一个标量).

第 2 步的计算过程如[图 3](#fig-attn-step2) 所示。

<a id="fig-attn-step2"></a>

![图 3](/img/NeuralNetwork/attentionCalculationStepByStep/fig02_step2.png)

*图 3：第一层：bank 的 Query 只与自身的 Key 计算权重，得到 $$\mathbf{z}_{\text b}^{(2)}$$*

3\) 第二个词 rate 的 Token 用第一层的矩阵$$\mathbf{W}_{\text k}^{(1)}$$生成对应的 Key 向量：

$$
\mathbf{k}_{\text r}^{(1)} = \mathbf{W}_{\text k}^{(1)} \mathbf{z}_{r}^{(1)}
$$

同时用第一层的矩阵$$\mathbf{W}_{\text v}^{(1)}$$生成对应的 Value 向量：

$$
\mathbf{v}_{\text r}^{(1)} = \mathbf{W}_{\text v}^{(1)} \mathbf{z}_{r}^{(1)}
$$

第 3 步的计算过程如[图 4](#fig-attn-step3) 所示。

<a id="fig-attn-step3"></a>

![图 4](/img/NeuralNetwork/attentionCalculationStepByStep/fig03_step3.png)

*图 4：第一层：rate 生成 Key 向量 $$\mathbf{k}_{\text r}^{(1)}$$ 和 Value 向量 $$\mathbf{v}_{\text r}^{(1)}$$*

4\) 计算第一层的 rate 发给第二层 rate 的信息 $$\mathbf{z}_{\text r}^{(2)}$$:

先用矩阵 $$\mathbf{W}_{\text q}^{(1)}$$ 生成 rate 的 Query 向量 $$\mathbf{q}_{\text r}^{(1)} =\mathbf{W}_{\text q}^{(1)} \mathbf{z}_{r}^{(1)}$$.

此时，第一个词 bank 已经处理，是已知的，现在又有第二个词 rate，这时需要计算两个权重信息：

$$
\begin{aligned}
c_{\text{rb}}&=(\mathbf{q}_{\text r}^{(1)})^{\text T} \mathbf{k}_{\text b}^{(1)} / \sqrt{d} \\
c_{\text{rr}}&=(\mathbf{q}_{\text r}^{(1)})^{\text T} \mathbf{k}_{\text r}^{(1)} / \sqrt{d}
\end{aligned}
$$

$$
\alpha_{\text{r,b}}^{(1)}, \alpha_{\text{r,r}}^{(1)} = \operatorname*{softmax}( c_{\text{rb}},c_{\text{rr}} )
$$

这里需要特别注意的是：softmax 函数是对两个点积的结果联合计算一个比例系数，这些系数的和是 1，即百分比。

用这两个权重信息来对两个 Value 向量做加权求和得到输出向量$$\mathbf{z}_{\text r}^{(2)}$$:

$$
\mathbf{z}_{\text r}^{(2)} = \alpha_{\text{r,b}}^{(1)} \mathbf{v}_{\text b}^{(1)} + \alpha_{\text{r,r}}^{(1)} \mathbf{v}_{\text r}^{(1)}
$$

第 4 步的计算过程如[图 5](#fig-attn-step4) 所示。

<a id="fig-attn-step4"></a>

![图 5](/img/NeuralNetwork/attentionCalculationStepByStep/fig04_step4.png)

*图 5：第一层：rate 的 Query 与 bank、rate 的 Key 计算权重，加权求和得到 $$\mathbf{z}_{\text r}^{(2)}$$*

5\) 第三个词 is 的 Token 用第一层的矩阵$$\mathbf{W}_{\text k}^{(1)}$$生成对应的 Key 向量：

$$
\mathbf{k}_{\text i}^{(1)} = \mathbf{W}_{\text k}^{(1)} \mathbf{z}_{i}^{(1)}
$$

同时用第一层的矩阵$$\mathbf{W}_{\text v}^{(1)}$$生成对应的 Value 向量：

$$
\mathbf{v}_{\text i}^{(1)} = \mathbf{W}_{\text v}^{(1)} \mathbf{z}_{i}^{(1)}
$$

第 5 步的计算过程如[图 6](#fig-attn-step5) 所示。

<a id="fig-attn-step5"></a>

![图 6](/img/NeuralNetwork/attentionCalculationStepByStep/fig05_step5.png)

*图 6：第一层：is 生成 Key 向量 $$\mathbf{k}_{\text i}^{(1)}$$ 和 Value 向量 $$\mathbf{v}_{\text i}^{(1)}$$*

6\) 计算第一层的 is 发给第二层 is 的信息 $$\mathbf{z}_{\text i}^{(2)}$$:

先用矩阵 $$\mathbf{W}_{\text q}^{(1)}$$ 生成 is 的 Query 向量 $$\mathbf{q}_{\text i}^{(1)} =\mathbf{W}_{\text q}^{(1)} \mathbf{z}_{i}^{(1)}$$.

此时，第一个词 bank 和第二个词 rate 已经处理，是已知的，现在又有第三个词 is，这时需要计算三个权重信息：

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

用这三个权重信息来对三个 Value 向量做加权求和得到输出向量$$\mathbf{z}_{\text i}^{(2)}$$:

$$
\mathbf{z}_{\text i}^{(2)} = \alpha_{\text{i,b}}^{(1)} \mathbf{v}_{\text b}^{(1)} + \alpha_{\text{i,r}}^{(1)} \mathbf{v}_{\text r}^{(1)} + \alpha_{\text{i,i}}^{(1)} \mathbf{v}_{\text i}^{(1)}
$$

第 6 步的计算过程如[图 7](#fig-attn-step6) 所示。

<a id="fig-attn-step6"></a>

![图 7](/img/NeuralNetwork/attentionCalculationStepByStep/fig06_step6.png)

*图 7：第一层：is 的 Query 与前三个词的 Key 计算权重，加权求和得到 $$\mathbf{z}_{\text i}^{(2)}$$*

7\) 第四个词 very 的 Token 用第一层的矩阵$$\mathbf{W}_{\text k}^{(1)}$$生成对应的 Key 向量：

$$
\mathbf{k}_{\text v}^{(1)} = \mathbf{W}_{\text k}^{(1)} \mathbf{z}_{v}^{(1)}
$$

同时用第一层的矩阵$$\mathbf{W}_{\text v}^{(1)}$$生成对应的 Value 向量：

$$
\mathbf{v}_{\text v}^{(1)} = \mathbf{W}_{\text v}^{(1)} \mathbf{z}_{v}^{(1)}
$$

第 7 步的计算过程如[图 8](#fig-attn-step7) 所示。

<a id="fig-attn-step7"></a>

![图 8](/img/NeuralNetwork/attentionCalculationStepByStep/fig07_step7.png)

*图 8：第一层：very 生成 Key 向量 $$\mathbf{k}_{\text v}^{(1)}$$ 和 Value 向量 $$\mathbf{v}_{\text v}^{(1)}$$*

8\) 计算第一层的 very 发给第二层 very 的信息 $$\mathbf{z}_{\text v}^{(2)}$$:

先用矩阵 $$\mathbf{W}_{\text q}^{(1)}$$ 生成 very 的 Query 向量 $$\mathbf{q}_{\text v}^{(1)} =\mathbf{W}_{\text q}^{(1)} \mathbf{z}_{v}^{(1)}$$.

此时，第一个词 bank ,第二个词 rate 和第三个词 is 已经处理，是已知的，现在又有第四个词 very，这时需要计算四个权重信息：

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

用这四个权重信息来对四个 Value 向量做加权求和得到输出向量$$\mathbf{z}_{\text v}^{(2)}$$:

$$
\mathbf{z}_{\text v}^{(2)} = \alpha_{\text{v,b}}^{(1)} \mathbf{v}_{\text b}^{(1)} + \alpha_{\text{v,r}}^{(1)} \mathbf{v}_{\text r}^{(1)} + \alpha_{\text{v,i}}^{(1)} \mathbf{v}_{\text i}^{(1)} + \alpha_{\text{v,v}}^{(1)} \mathbf{v}_{\text v}^{(1)}
$$

第 8 步的计算过程如[图 9](#fig-attn-step8) 所示。

<a id="fig-attn-step8"></a>

![图 9](/img/NeuralNetwork/attentionCalculationStepByStep/fig08_step8.png)

*图 9：第一层：very 的 Query 与前四个词的 Key 计算权重，加权求和得到 $$\mathbf{z}_{\text v}^{(2)}$$*

至此，第一层的计算已经做完，第二层已经有了对应的输入，4个新向量，即 $$\mathbf{z}_{\text b}^{(2)}, \mathbf{z}_{\text r}^{(2)}, \mathbf{z}_{\text i}^{(2)}, \mathbf{z}_{\text v}^{(2)}$$.

因为第二层是最后一层（最后一层 attention 层），因此，无需对每个 Token 都生成输出，只需要计算最后一个 Token 输出，用来预测一个需要生成的词。

9\) 每个 Token 都用第二层的矩阵$$\mathbf{W}_{\text k}^{(2)}$$生成对应的 Key 向量：

$$
\begin{aligned}
\mathbf{k}_{\text b}^{(2)} &= \mathbf{W}_{\text k}^{(2)} \mathbf{z}_{b}^{(2)} \\
\mathbf{k}_{\text r}^{(2)} &= \mathbf{W}_{\text k}^{(2)} \mathbf{z}_{r}^{(2)} \\
\mathbf{k}_{\text i}^{(2)} &= \mathbf{W}_{\text k}^{(2)} \mathbf{z}_{i}^{(2)} \\
\mathbf{k}_{\text v}^{(2)} &= \mathbf{W}_{\text k}^{(2)} \mathbf{z}_{v}^{(2)}
\end{aligned}
$$

第 9 步的计算过程如[图 10](#fig-attn-step9) 所示。

<a id="fig-attn-step9"></a>

![图 10](/img/NeuralNetwork/attentionCalculationStepByStep/fig09_step9.png)

*图 10：第二层：每个 Token 用 $$\mathbf{W}_{\text k}^{(2)}$$ 生成 Key 向量*

10\) 每个 Token 都用第二层的矩阵$$\mathbf{W}_{\text v}^{(2)}$$生成对应的 Value 向量：

$$
\begin{aligned}
\mathbf{v}_{\text b}^{(2)} &= \mathbf{W}_{\text v}^{(2)} \mathbf{z}_{b}^{(2)} \\
\mathbf{v}_{\text r}^{(2)} &= \mathbf{W}_{\text v}^{(2)} \mathbf{z}_{r}^{(2)} \\
\mathbf{v}_{\text i}^{(2)} &= \mathbf{W}_{\text v}^{(2)} \mathbf{z}_{i}^{(2)} \\
\mathbf{v}_{\text v}^{(2)} &= \mathbf{W}_{\text v}^{(2)} \mathbf{z}_{v}^{(2)}
\end{aligned}
$$

第 10 步的计算过程如[图 11](#fig-attn-step10) 所示。

<a id="fig-attn-step10"></a>

![图 11](/img/NeuralNetwork/attentionCalculationStepByStep/fig10_step10.png)

*图 11：第二层：每个 Token 用 $$\mathbf{W}_{\text v}^{(2)}$$ 生成 Value 向量*

11\) 计算第二层的 very 的输出向量 $$\mathbf{z}_{\text v}^{(3)}$$:

先用矩阵 $$\mathbf{W}_{\text q}^{(2)}$$ 生成 very 的 Query 向量 $$\mathbf{q}_{\text v}^{(2)} =\mathbf{W}_{\text q}^{(2)} \mathbf{z}_{v}^{(2)}$$.

此时，是处理第四个词 very，这时需要计算四个权重信息：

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

用这四个权重信息来对四个 Value 向量做加权求和得到输出向量$$\mathbf{z}_{\text v}^{(3)}$$:

$$
\mathbf{z}_{\text v}^{(3)} = \alpha_{\text{v,b}}^{(2)} \mathbf{v}_{\text b}^{(2)} + \alpha_{\text{v,r}}^{(2)} \mathbf{v}_{\text r}^{(2)} + \alpha_{\text{v,i}}^{(2)} \mathbf{v}_{\text i}^{(2)} + \alpha_{\text{v,v}}^{(2)} \mathbf{v}_{\text v}^{(2)}
$$

第 11 步的计算过程如[图 12](#fig-attn-step11) 所示。

<a id="fig-attn-step11"></a>

![图 12](/img/NeuralNetwork/attentionCalculationStepByStep/fig11_step11.png)

*图 12：第二层：very 的 Query 与所有 Key 计算权重，加权求和得到输出 $$\mathbf{z}_{\text v}^{(3)}$$*

12\) 我们省略其他后续步骤，假如这个 $$\mathbf{z}_{\text v}^{(3)}$$ 是最后输出的向量，用这个向量在词表（可能有几十万个词）中比对，计算出相关系数。找出相关系数较高的几个词，在这几个词中按概率选择一个作为输出，比如相关系数较高的两个词可能是 low 和 high，按概率随机选择一个词，例如 high。

这时就有 5 个词了： bank rate is very high,这五个词再重复之前的步骤，只是这时输入的词 token 有 5 个了 $$\mathbf{z}_{\text b}^{(1)},\mathbf{z}_{\text r}^{(1)},\mathbf{z}_{\text i}^{(1)},\mathbf{z}_{\text v}^{(1)},\mathbf{z}_{\text h}^{(1)}$$.

第 12 步的计算过程如[图 13](#fig-attn-step12) 所示。

<a id="fig-attn-step12"></a>

![图 13](/img/NeuralNetwork/attentionCalculationStepByStep/fig12_step12.png)

*图 13：用 $$\mathbf{z}_{\text v}^{(3)}$$ 在词表中比对，选出下一个词 high*

然后基本上是重复之前步骤，下面也罗列在此：

13\) 第一个词 bank 的 Token 用第一层的矩阵$$\mathbf{W}_{\text k}^{(1)}$$生成对应的 Key 向量：

$$
\mathbf{k}_{\text b}^{(1)} = \mathbf{W}_{\text k}^{(1)} \mathbf{z}_{b}^{(1)}
$$

同时用第一层的矩阵$$\mathbf{W}_{\text v}^{(1)}$$生成对应的 Value 向量：

$$
\mathbf{v}_{\text b}^{(1)} = \mathbf{W}_{\text v}^{(1)} \mathbf{z}_{b}^{(1)}
$$

第 13 步的计算过程如[图 14](#fig-attn-step13) 所示。

<a id="fig-attn-step13"></a>

![图 14](/img/NeuralNetwork/attentionCalculationStepByStep/fig13_step13.png)

*图 14：第二轮，第一层：bank 生成 Key 向量和 Value 向量*

14\) 计算第一层 的 bank 发给第二层 bank 的信息 $$\mathbf{z}_{\text b}^{(2)}$$:

先用矩阵 $$\mathbf{W}_{\text q}^{(1)}$$ 生成 bank 的 Query 向量 $$\mathbf{q}_{\text b}^{(1)} =\mathbf{W}_{\text q}^{(1)} \mathbf{z}_{b}^{(1)}$$.

再用 Query 向量与在这个词 bank 以及之前的词的 Key 向量计算权重信息，因为目前只有 bank 这个词，后面的词还没有被模型看到，所以只有一个权重信息。

$$
c_{\text{bb}}=(\mathbf{q}_{\text b}^{(1)})^{\text T} \mathbf{k}_{\text b}^{(1)} / \sqrt{d}
$$

$$
\alpha_{\text{b,b}}^{(1)} = \operatorname*{softmax}( c_{\text{bb}} )
$$

其中 d 是 Token 向量中元素的个数。

用这个权重信息来计算输出的 $$\mathbf{z}_{\text b}^{(2)}$$:

$$
\mathbf{z}_{\text b}^{(2)} = \alpha_{\text{b,b}}^{(1)} \mathbf{v}_{\text b}^{(1)}
$$

相当于用 bank 这个 Token 对应的 value(这是一个向量)乘以一个缩放系数 $$\alpha_{\text{b,b}}^{(1)}$$(这是一个标量).

第 14 步的计算过程如[图 15](#fig-attn-step14) 所示。

<a id="fig-attn-step14"></a>

![图 15](/img/NeuralNetwork/attentionCalculationStepByStep/fig14_step14.png)

*图 15：第二轮，第一层：bank 的 Query 只与自身的 Key 计算权重，得到 $$\mathbf{z}_{\text b}^{(2)}$$*

15\) 第二个词 rate 的 Token 用第一层的矩阵$$\mathbf{W}_{\text k}^{(1)}$$生成对应的 Key 向量：

$$
\mathbf{k}_{\text r}^{(1)} = \mathbf{W}_{\text k}^{(1)} \mathbf{z}_{r}^{(1)}
$$

同时用第一层的矩阵$$\mathbf{W}_{\text v}^{(1)}$$生成对应的 Value 向量：

$$
\mathbf{v}_{\text r}^{(1)} = \mathbf{W}_{\text v}^{(1)} \mathbf{z}_{r}^{(1)}
$$

第 15 步的计算过程如[图 16](#fig-attn-step15) 所示。

<a id="fig-attn-step15"></a>

![图 16](/img/NeuralNetwork/attentionCalculationStepByStep/fig15_step15.png)

*图 16：第二轮，第一层：rate 生成 Key 向量和 Value 向量*

16\) 计算第一层的 rate 发给第二层 rate 的信息 $$\mathbf{z}_{\text r}^{(2)}$$:

先用矩阵 $$\mathbf{W}_{\text q}^{(1)}$$ 生成 rate 的 Query 向量 $$\mathbf{q}_{\text r}^{(1)} =\mathbf{W}_{\text q}^{(1)} \mathbf{z}_{r}^{(1)}$$.

此时，第一个词 bank 已经处理，是已知的，现在又有第二个词 rate，这时需要计算两个权重信息：

$$
\begin{aligned}
c_{\text{rb}}&=(\mathbf{q}_{\text r}^{(1)})^{\text T} \mathbf{k}_{\text b}^{(1)} / \sqrt{d} \\
c_{\text{rr}}&=(\mathbf{q}_{\text r}^{(1)})^{\text T} \mathbf{k}_{\text r}^{(1)} / \sqrt{d}
\end{aligned}
$$

$$
\alpha_{\text{r,b}}^{(1)}, \alpha_{\text{r,r}}^{(1)} = \operatorname*{softmax}( c_{\text{rb}},c_{\text{rr}} )
$$

用这两个权重信息来对两个 Value 向量做加权求和得到输出向量$$\mathbf{z}_{\text r}^{(2)}$$:

$$
\mathbf{z}_{\text r}^{(2)} = \alpha_{\text{r,b}}^{(1)} \mathbf{v}_{\text b}^{(1)} + \alpha_{\text{r,r}}^{(1)} \mathbf{v}_{\text r}^{(1)}
$$

第 16 步的计算过程如[图 17](#fig-attn-step16) 所示。

<a id="fig-attn-step16"></a>

![图 17](/img/NeuralNetwork/attentionCalculationStepByStep/fig16_step16.png)

*图 17：第二轮，第一层：rate 的 Query 与 bank、rate 的 Key 计算权重，得到 $$\mathbf{z}_{\text r}^{(2)}$$*

17\) 第三个词 is 的 Token 用第一层的矩阵$$\mathbf{W}_{\text k}^{(1)}$$生成对应的 Key 向量：

$$
\mathbf{k}_{\text i}^{(1)} = \mathbf{W}_{\text k}^{(1)} \mathbf{z}_{i}^{(1)}
$$

同时用第一层的矩阵$$\mathbf{W}_{\text v}^{(1)}$$生成对应的 Value 向量：

$$
\mathbf{v}_{\text i}^{(1)} = \mathbf{W}_{\text v}^{(1)} \mathbf{z}_{i}^{(1)}
$$

第 17 步的计算过程如[图 18](#fig-attn-step17) 所示。

<a id="fig-attn-step17"></a>

![图 18](/img/NeuralNetwork/attentionCalculationStepByStep/fig17_step17.png)

*图 18：第二轮，第一层：is 生成 Key 向量和 Value 向量*

18\) 计算第一层的 is 发给第二层 is 的信息 $$\mathbf{z}_{\text i}^{(2)}$$:

先用矩阵 $$\mathbf{W}_{\text q}^{(1)}$$ 生成 is 的 Query 向量 $$\mathbf{q}_{\text i}^{(1)} =\mathbf{W}_{\text q}^{(1)} \mathbf{z}_{i}^{(1)}$$.

此时，第一个词 bank 和第二个词 rate 已经处理，是已知的，现在又有第三个词 is，这时需要计算三个权重信息：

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

用这三个权重信息来对三个 Value 向量做加权求和得到输出向量$$\mathbf{z}_{\text i}^{(2)}$$:

$$
\mathbf{z}_{\text i}^{(2)} = \alpha_{\text{i,b}}^{(1)} \mathbf{v}_{\text b}^{(1)} + \alpha_{\text{i,r}}^{(1)} \mathbf{v}_{\text r}^{(1)} + \alpha_{\text{i,i}}^{(1)} \mathbf{v}_{\text i}^{(1)}
$$

第 18 步的计算过程如[图 19](#fig-attn-step18) 所示。

<a id="fig-attn-step18"></a>

![图 19](/img/NeuralNetwork/attentionCalculationStepByStep/fig18_step18.png)

*图 19：第二轮，第一层：is 的 Query 与前三个词的 Key 计算权重，得到 $$\mathbf{z}_{\text i}^{(2)}$$*

19\) 第四个词 very 的 Token 用第一层的矩阵$$\mathbf{W}_{\text k}^{(1)}$$生成对应的 Key 向量：

$$
\mathbf{k}_{\text v}^{(1)} = \mathbf{W}_{\text k}^{(1)} \mathbf{z}_{v}^{(1)}
$$

同时用第一层的矩阵$$\mathbf{W}_{\text v}^{(1)}$$生成对应的 Value 向量：

$$
\mathbf{v}_{\text v}^{(1)} = \mathbf{W}_{\text v}^{(1)} \mathbf{z}_{v}^{(1)}
$$

第 19 步的计算过程如[图 20](#fig-attn-step19) 所示。

<a id="fig-attn-step19"></a>

![图 20](/img/NeuralNetwork/attentionCalculationStepByStep/fig19_step19.png)

*图 20：第二轮，第一层：very 生成 Key 向量和 Value 向量*

20\) 计算第一层的 very 发给第二层 very 的信息 $$\mathbf{z}_{\text v}^{(2)}$$:

先用矩阵 $$\mathbf{W}_{\text q}^{(1)}$$ 生成 very 的 Query 向量 $$\mathbf{q}_{\text v}^{(1)} =\mathbf{W}_{\text q}^{(1)} \mathbf{z}_{v}^{(1)}$$.

此时，第一个词 bank ,第二个词 rate 和第三个词 is 已经处理，是已知的，现在又有第四个词 very，这时需要计算四个权重信息：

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

用这四个权重信息来对四个 Value 向量做加权求和得到输出向量$$\mathbf{z}_{\text v}^{(2)}$$:

$$
\mathbf{z}_{\text v}^{(2)} = \alpha_{\text{v,b}}^{(1)} \mathbf{v}_{\text b}^{(1)} + \alpha_{\text{v,r}}^{(1)} \mathbf{v}_{\text r}^{(1)} + \alpha_{\text{v,i}}^{(1)} \mathbf{v}_{\text i}^{(1)} + \alpha_{\text{v,v}}^{(1)} \mathbf{v}_{\text v}^{(1)}
$$

第 20 步的计算过程如[图 21](#fig-attn-step20) 所示。

<a id="fig-attn-step20"></a>

![图 21](/img/NeuralNetwork/attentionCalculationStepByStep/fig20_step20.png)

*图 21：第二轮，第一层：very 的 Query 与前四个词的 Key 计算权重，得到 $$\mathbf{z}_{\text v}^{(2)}$$*

21\) 第五个词 high 的 Token 用第一层的矩阵$$\mathbf{W}_{\text k}^{(1)}$$生成对应的 Key 向量：

$$
\mathbf{k}_{\text h}^{(1)} = \mathbf{W}_{\text k}^{(1)} \mathbf{z}_{h}^{(1)}
$$

同时用第一层的矩阵$$\mathbf{W}_{\text v}^{(1)}$$生成对应的 Value 向量：

$$
\mathbf{v}_{\text h}^{(1)} = \mathbf{W}_{\text v}^{(1)} \mathbf{z}_{h}^{(1)}
$$

第 21 步的计算过程如[图 22](#fig-attn-step21) 所示。

<a id="fig-attn-step21"></a>

![图 22](/img/NeuralNetwork/attentionCalculationStepByStep/fig21_step21.png)

*图 22：第二轮，第一层：新词 high 生成 Key 向量 $$\mathbf{k}_{\text h}^{(1)}$$ 和 Value 向量 $$\mathbf{v}_{\text h}^{(1)}$$*

22\) 计算第一层的 high 发给第二层 high 的信息 $$\mathbf{z}_{\text h}^{(2)}$$:

先用矩阵 $$\mathbf{W}_{\text q}^{(1)}$$ 生成 high 的 Query 向量 $$\mathbf{q}_{\text h}^{(1)} =\mathbf{W}_{\text q}^{(1)} \mathbf{z}_{h}^{(1)}$$.

此时，第一个词 bank ,第二个词 rate 第三个词 is 和第四个词 very, 已经处理，是已知的，现在又有第5个词 high，这时需要计算5个权重信息：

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

用这5个权重信息来对5个 Value 向量做加权求和得到输出向量$$\mathbf{z}_{\text h}^{(2)}$$:

$$
\mathbf{z}_{\text h}^{(2)} = \alpha_{\text{h,b}}^{(1)} \mathbf{v}_{\text b}^{(1)} + \alpha_{\text{h,r}}^{(1)} \mathbf{v}_{\text r}^{(1)} + \alpha_{\text{h,i}}^{(1)} \mathbf{v}_{\text i}^{(1)} + \alpha_{\text{h,v}}^{(1)} \mathbf{v}_{\text v}^{(1)} + \alpha_{\text{h,h}}^{(1)} \mathbf{v}_{\text h}^{(1)}
$$

第 22 步的计算过程如[图 23](#fig-attn-step22) 所示。

<a id="fig-attn-step22"></a>

![图 23](/img/NeuralNetwork/attentionCalculationStepByStep/fig22_step22.png)

*图 23：第二轮，第一层：high 的 Query 与全部 5 个词的 Key 计算权重，加权求和得到 $$\mathbf{z}_{\text h}^{(2)}$$*

至此，第一层的计算已经做完，第二层已经有了对应的输入，5个新向量，即

$$
\mathbf{z}_{\text b}^{(2)},\mathbf{z}_{\text r}^{(2)},\mathbf{z}_{\text i}^{(2)},\mathbf{z}_{\text v}^{(2)},\mathbf{z}_{\text h}^{(2)}
$$

因为第二层是最后一层（最后一层 attention 层），因此，无需对每个 Token 都生成输出，只需要计算最后一个 Token 输出，用来预测一个需要生成的词。

23\) 每个 Token 都用第二层的矩阵$$\mathbf{W}_{\text k}^{(2)}$$生成对应的 Key 向量：

$$
\begin{aligned}
\mathbf{k}_{\text b}^{(2)} &= \mathbf{W}_{\text k}^{(2)} \mathbf{z}_{b}^{(2)} \\
\mathbf{k}_{\text r}^{(2)} &= \mathbf{W}_{\text k}^{(2)} \mathbf{z}_{r}^{(2)} \\
\mathbf{k}_{\text i}^{(2)} &= \mathbf{W}_{\text k}^{(2)} \mathbf{z}_{i}^{(2)} \\
\mathbf{k}_{\text v}^{(2)} &= \mathbf{W}_{\text k}^{(2)} \mathbf{z}_{v}^{(2)} \\
\mathbf{k}_{\text h}^{(2)} &= \mathbf{W}_{\text k}^{(2)} \mathbf{z}_{h}^{(2)}
\end{aligned}
$$

第 23 步的计算过程如[图 24](#fig-attn-step23) 所示。

<a id="fig-attn-step23"></a>

![图 24](/img/NeuralNetwork/attentionCalculationStepByStep/fig23_step23.png)

*图 24：第二轮，第二层：每个 Token 用 $$\mathbf{W}_{\text k}^{(2)}$$ 生成 Key 向量*

24\) 每个 Token 都用第二层的矩阵$$\mathbf{W}_{\text v}^{(2)}$$生成对应的 Value 向量：

$$
\begin{aligned}
\mathbf{v}_{\text b}^{(2)} &= \mathbf{W}_{\text v}^{(2)} \mathbf{z}_{b}^{(2)} \\
\mathbf{v}_{\text r}^{(2)} &= \mathbf{W}_{\text v}^{(2)} \mathbf{z}_{r}^{(2)} \\
\mathbf{v}_{\text i}^{(2)} &= \mathbf{W}_{\text v}^{(2)} \mathbf{z}_{i}^{(2)} \\
\mathbf{v}_{\text v}^{(2)} &= \mathbf{W}_{\text v}^{(2)} \mathbf{z}_{v}^{(2)} \\
\mathbf{v}_{\text h}^{(2)} &= \mathbf{W}_{\text v}^{(2)} \mathbf{z}_{h}^{(2)}
\end{aligned}
$$

第 24 步的计算过程如[图 25](#fig-attn-step24) 所示。

<a id="fig-attn-step24"></a>

![图 25](/img/NeuralNetwork/attentionCalculationStepByStep/fig24_step24.png)

*图 25：第二轮，第二层：每个 Token 用 $$\mathbf{W}_{\text v}^{(2)}$$ 生成 Value 向量*

25\) 计算第二层的 high 的输出向量 $$\mathbf{z}_{\text h}^{(3)}$$:

先用矩阵 $$\mathbf{W}_{\text q}^{(2)}$$ 生成 high 的 Query 向量 $$\mathbf{q}_{\text h}^{(2)} =\mathbf{W}_{\text q}^{(2)} \mathbf{z}_{h}^{(2)}$$.

此时，是处理第5个词 high，这时需要计算5个权重信息：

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

用这5个权重信息来对5个 Value 向量做加权求和得到输出向量$$\mathbf{z}_{\text h}^{(3)}$$:

$$
\mathbf{z}_{\text h}^{(3)} = \alpha_{\text{h,b}}^{(2)} \mathbf{v}_{\text b}^{(2)} + \alpha_{\text{h,r}}^{(2)} \mathbf{v}_{\text r}^{(2)} + \alpha_{\text{h,i}}^{(2)} \mathbf{v}_{\text i}^{(2)} + \alpha_{\text{h,v}}^{(2)} \mathbf{v}_{\text v}^{(2)} + \alpha_{\text{h,h}}^{(2)} \mathbf{v}_{\text h}^{(2)}
$$

第 25 步的计算过程如[图 26](#fig-attn-step25) 所示。

<a id="fig-attn-step25"></a>

![图 26](/img/NeuralNetwork/attentionCalculationStepByStep/fig25_step25.png)

*图 26：第二轮，第二层：high 的 Query 与所有 Key 计算权重，加权求和得到输出 $$\mathbf{z}_{\text h}^{(3)}$$*

26\) 我们省略其他后续步骤，假如这个 $$\mathbf{z}_{\text h}^{(3)}$$ 是最后输出的向量，用这个向量在词表（可能有几十万个词）中比对，计算出相关系数。找出相关系数较高的几个词，在这几个词中按概率随机选择一个作为输出，比如相关系数较高的两个词可能是 now 和 today，按概率随机选择一个词，例如 today。

这时就有 6 个词了： bank rate is very high today ,这6个词再重复之前的步骤，只是这时输入的词 token 有 6 个了 $$\mathbf{z}_{\text b}^{(1)},\mathbf{z}_{\text r}^{(1)},\mathbf{z}_{\text i}^{(1)},\mathbf{z}_{\text v}^{(1)},\mathbf{z}_{\text h}^{(1)},\mathbf{z}_{\text t}^{(1)}$$.

第 26 步的计算过程如[图 27](#fig-attn-step26) 所示。

<a id="fig-attn-step26"></a>

![图 27](/img/NeuralNetwork/attentionCalculationStepByStep/fig26_step26.png)

*图 27：用 $$\mathbf{z}_{\text h}^{(3)}$$ 在词表中比对，选出下一个词 today*

以上就是 attention 注意力机制的工作过程，这里面省略了很多中间环节，例如 normalization 等。
