---
layout: default
title: "Encoder-Decoder 的计算过程"
back_url: /index.html?lang=zh
---
# Encoder-Decoder 的计算过程

前一篇文章用一个两层的模型，解释了 decoder 中带掩码的自注意力的计算过程。这篇文章沿用同样的方法，讲经典论文 Attention Is All You Need 中的完整架构：它由 encoder 和 decoder 两部分组成，适合翻译这类任务。

我们以翻译为例：把英文句子 "bank rate is very high" 翻译成中文“银行利率很高”。

- **Encoder**（图中下方）：先把英文句子完整读一遍。它的自注意力**不带掩码**，每个词都能看到整句话。
- **Decoder**（图中上方）：从起始符 BOS 开始，逐词生成中文。它的每一层有两种注意力：先是前一篇讲过的**带掩码的自注意力**，再是**交叉注意力**，用来查看 encoder 读到的英文原句。

![总体示意图](/img/NeuralNetwork/encoder_decoder/Chinese/step00.png)

为了演示方便，做了如下简化：encoder 和 decoder 都只有两层，单头注意力；省略输出矩阵、残差和 LayerNorm；每次注意力之后的 FFN 只当作一个整体处理。图中的注意力权重和词表概率是示意值，用来展示词与词之间的关系，不是真实模型算出来的。

图中 encoder 的 5 个英文词，用各词的首字母做下标；decoder 的词按位置编号，BOS 为 0，“银行”为 1，“利率”为 2，“很”为 3。

## Encoder

**1)** Encoder 第 1 层：5 个英文词同时用本层的三个矩阵，生成各自的 Query、Key 和 Value。和 decoder 的最后一层不同，encoder 每一层的每个词都需要 Query，因为每个词都要有输出。

![第 1 步](/img/NeuralNetwork/encoder_decoder/Chinese/step01.png)

**2)** 计算 bank 的输出。bank 的 Query 和**全部 5 个词**的 Key 做点积，包括它后面的 rate、is、very、high，这就是“不带掩码”的意思。softmax 把这些分数一起归一化成权重，再用权重对 5 个 Value 加权求和，经过 FFN 后作为第 2 层的输入。rate 的权重较大，所以 bank 的新向量带上了“利率”的上下文，更偏向“银行”，而不是“河岸”。

![第 2 步](/img/NeuralNetwork/encoder_decoder/Chinese/step02.png)

**3)** 计算 rate 的输出。过程和 bank 相同，同样看全部 5 个词。它对自己的权重最大，其次是 bank。

![第 3 步](/img/NeuralNetwork/encoder_decoder/Chinese/step03.png)

**4)** 计算 is 的输出。它的权重分布比较平均。

![第 4 步](/img/NeuralNetwork/encoder_decoder/Chinese/step04.png)

**5)** 计算 very 的输出。very 最关注它后面的 high。在带掩码的 decoder 中，very 看不到 high；在 encoder 中则可以直接看到。

![第 5 步](/img/NeuralNetwork/encoder_decoder/Chinese/step05.png)

**6)** 计算 high 的输出。它主要关注自己和 very。至此 encoder 第 1 层算完，得到 5 个新向量，作为第 2 层的输入。

![第 6 步](/img/NeuralNetwork/encoder_decoder/Chinese/step06.png)

**7)** Encoder 第 2 层：5 个新向量用第 2 层自己的矩阵，重新生成 Query、Key 和 Value。

![第 7 步](/img/NeuralNetwork/encoder_decoder/Chinese/step07.png)

**8) ～ 12)** 第 2 层逐个计算 5 个词的输出，过程和第 1 层相同。每个词的结果经过 FFN，就是 encoder 的最终输出 h。

**8)** bank：主要关注自己和 rate。

![第 8 步](/img/NeuralNetwork/encoder_decoder/Chinese/step08.png)

**9)** rate：最关注自己。

![第 9 步](/img/NeuralNetwork/encoder_decoder/Chinese/step09.png)

**10)** is：最关注 rate。

![第 10 步](/img/NeuralNetwork/encoder_decoder/Chinese/step10.png)

**11)** very：最关注 high。

![第 11 步](/img/NeuralNetwork/encoder_decoder/Chinese/step11.png)

**12)** high。算完后 encoder 结束，得到 5 个输出向量 h。它们只算这一次，之后 decoder 生成每个词都会用到。

![第 12 步](/img/NeuralNetwork/encoder_decoder/Chinese/step12.png)

## Decoder

Decoder 从 BOS 开始，每次生成一个中文词。每一层先做带掩码的自注意力：这时译文还没有完整生成出来，所以每个词只能看到自己和前面已经翻译出来的词，看不到还没有翻译出来的词。然后用自注意力的输出生成交叉注意力的 Query，去查 encoder 的输出 h，最后经过 FFN 送到下一层。

### 生成第 1 个词：银行

**13)** Decoder 第 1 层，带掩码的自注意力。BOS 用本层的三个矩阵生成 Query、Key 和 Value。前面没有别的词，只有一个分数，softmax 后权重一定是 1，所以输出就是 BOS 自己的 Value。这一步对生成第一个词没有帮助，需要的信息要靠下一步的交叉注意力。

![第 13 步](/img/NeuralNetwork/encoder_decoder/Chinese/step13.png)

**14)** Decoder 第 1 层，交叉注意力。先用 encoder 的 5 个输出 h，乘以本层交叉注意力的矩阵，得到 5 个 Key 和 5 个 Value。它们只算这一次，之后一直复用。再用上一步自注意力的输出生成 Query，和 5 个英文词的 Key 做点积。交叉注意力**不加掩码**，英文原句的每个词都能看到。这里 bank 的权重最大。加权求和后经过 FFN，作为 decoder 第 2 层的输入。

![第 14 步](/img/NeuralNetwork/encoder_decoder/Chinese/step14.png)

**15)** Decoder 第 2 层，带掩码的自注意力。仍然只有一个词，权重为 1。

![第 15 步](/img/NeuralNetwork/encoder_decoder/Chinese/step15.png)

**16)** Decoder 第 2 层，交叉注意力。用的是同一组 h，但乘的是第 2 层自己的矩阵，所以得到的 Key 和 Value 和第 1 层的不同。bank 的权重进一步升高。加权求和后经过 FFN，得到 decoder 的最终输出。

![第 16 步](/img/NeuralNetwork/encoder_decoder/Chinese/step16.png)

**17)** 预测第 1 个词。最终输出乘以输出矩阵，再做 softmax，得到中文词表上每个词的概率。“银行”的概率最高，远高于“河岸”。选出“银行”，接到 decoder 的输入后面。

![第 17 步](/img/NeuralNetwork/encoder_decoder/Chinese/step17.png)

### 生成第 2 个词：利率

从这一轮开始，每轮只需要计算新加入的词。旧词的 Key 和 Value 已经存在 KV Cache 中，encoder 一侧的 Key 和 Value 也直接复用。

**18)** 第 1 层自注意力。新词“银行”生成自己的 Query、Key 和 Value，和 BOS、“银行”两个词的 Key 计算权重，再对 Value 加权求和。

![第 18 步](/img/NeuralNetwork/encoder_decoder/Chinese/step18.png)

**19)** 第 1 层交叉注意力。这一次 rate 的权重最大，因为接下来要翻译的是“利率”。

![第 19 步](/img/NeuralNetwork/encoder_decoder/Chinese/step19.png)

**20)** 第 2 层自注意力。“银行”对自己的权重最大。

![第 20 步](/img/NeuralNetwork/encoder_decoder/Chinese/step20.png)

**21)** 第 2 层交叉注意力。rate 的权重进一步升高。

![第 21 步](/img/NeuralNetwork/encoder_decoder/Chinese/step21.png)

**22)** 预测：“利率”的概率最高，排在“利息”和“汇率”前面。选出“利率”。

![第 22 步](/img/NeuralNetwork/encoder_decoder/Chinese/step22.png)

### 生成第 3 个词：很

**23)** 第 1 层自注意力。新词“利率”最关注前面的“银行”。

![第 23 步](/img/NeuralNetwork/encoder_decoder/Chinese/step23.png)

**24)** 第 1 层交叉注意力。very 的权重最大。

![第 24 步](/img/NeuralNetwork/encoder_decoder/Chinese/step24.png)

**25)** 第 2 层自注意力。同样主要关注“银行”。

![第 25 步](/img/NeuralNetwork/encoder_decoder/Chinese/step25.png)

**26)** 第 2 层交叉注意力。very 的权重进一步升高。

![第 26 步](/img/NeuralNetwork/encoder_decoder/Chinese/step26.png)

**27)** 预测：“很”的概率最高，高于“非常”。选出“很”。

![第 27 步](/img/NeuralNetwork/encoder_decoder/Chinese/step27.png)

### 生成第 4 个词：高

**28)** 第 1 层自注意力。新词“很”最关注前面的“利率”。

![第 28 步](/img/NeuralNetwork/encoder_decoder/Chinese/step28.png)

**29)** 第 1 层交叉注意力。high 的权重最大。

![第 29 步](/img/NeuralNetwork/encoder_decoder/Chinese/step29.png)

**30)** 第 2 层自注意力。仍然主要关注“利率”。

![第 30 步](/img/NeuralNetwork/encoder_decoder/Chinese/step30.png)

**31)** 第 2 层交叉注意力。high 的权重进一步升高。

![第 31 步](/img/NeuralNetwork/encoder_decoder/Chinese/step31.png)

**32)** 预测：“高”的概率最高。译文“银行利率很高”生成完毕。下一轮模型会输出结束符，翻译结束。

![第 32 步](/img/NeuralNetwork/encoder_decoder/Chinese/step32.png)

## 小结

- Encoder 用**不带掩码**的自注意力，把整句英文读一遍，得到输出 h。它只算一次。
- Decoder 的每一层先做**带掩码**的自注意力，看已经生成的中文；再做**交叉注意力**，用自己的 Query 去查由 h 算出的 Key 和 Value，看英文原句。
- 一层的输出作为下一层的输入，最后一层的输出用来预测下一个词。
