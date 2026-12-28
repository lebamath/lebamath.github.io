---
layout: default
title: 首页
---

# 信息论

## 信道容量

[.信道容量的几个易混淆的公式](/chinese_version/information_theory/channel_capacity_different_formula)

[调制模式下的信道容量](/chinese_version/information_theory/channel_capacity_with_modulation)

[如何通过仿真评估信道编译码算法达到了香农限](/chinese_version/information_theory/how_to_evaluate_reach_to_channel_capacity)

# 通信基础

[BPSK 调制情况下的误比特率](/chinese_version/communication_basic/BER_under_BPSK_modulation)

[单边带双边带噪声说明](/chinese_version/communication_basic/single_side_double_side_noise)

[时频偏估计](/chinese_version/communication_basic/time_frequency_offset_estimation)

[浅析无线信道的数学表示](/chinese_version/communication_basic/wireless_channel_math_model)

[几个概率不等式](/chinese_version/communication_basic/several_probability_inequalities)

[高斯白噪声信道下对数自然比的推导](/chinese_version/communication_basic/llr_under_gaussion_white_noise)

[离散傅里叶变换对应的真实频率](/chinese_version/communication_basic/real_frequency_in_dft_transform)

[多径时延的影响](/chinese_version/communication_basic/multipath_effect_explain)

[多径频移对接收信号的影响](/chinese_version/communication_basic/multipath_freq_shift_explain)

[瑞利分布 rayleigh](/chinese_version/communication_basic/rayleigh_distribution)

[傅里叶变换能量不守恒问题](/chinese_version/communication_basic/energy_non_conservation_fourier_transform)

[天线极化](/chinese_version/communication_basic/antenna_polarization_intro)

# 信道编码

## 极化码

[极化码的 Belief Propagation 译码算法](/chinese_version/channel_coding/polar_code/belief_propagation_decoding_algorithm_for_polar_codes)

[极化码SCL译码的度量解释](/chinese_version/channel_coding/polar_code/interpretation_o_the_metric_of_SCL_decoding_for_polar_codes)

## LDPC译码浅析

[比特翻转译码浅析](/chinese_version/channel_coding/ldpc_intro/brief_analysis_of_bit_flipping_decoding)

[软判决译码算法浅析(一)](/chinese_version/channel_coding/ldpc_intro/brief_analysis_of_soft_decision_decoding_algorithms_part_one)

[软判决译码算法浅析(二)：降低运算量和算法描述](/chinese_version/channel_coding/ldpc_intro/brief_analysis_soft_decision_decoding2_reducing_computation)

[LDPC 软判决算法之似然比形式(一)](/chinese_version/channel_coding/ldpc_intro/likelihood_ratio_form_LDPC_soft_decision_algorithm)

[软判决算法之似然比形式: tanh-lambda 规则](/chinese_version/channel_coding/ldpc_intro/likelihood_ratio_form_LDPC_soft_decision_algorithm_tanh_lambda_rule)

[LDPC 软判决算法-- 引入Tanner图](/chinese_version/channel_coding/ldpc_intro/LDPC_Soft_Decision_Algorithm_Introducing_the_Tanner_Graph)

[多元LDPC译码算法](/chinese_version/channel_coding/ldpc_intro/Multi_ary_LDPC_Codes_decoding)

## 卷积码编码和译码--维特比 Viterbi 译码

[卷积码编码](/chinese_version/channel_coding/ConvolutionalCodeEncodingDecodingViterbiDecoding/ConvolutionalCodeEncoding)

[译码](/chinese_version/channel_coding/ConvolutionalCodeEncodingDecodingViterbiDecoding/ConvolutionalCodeDecoding)

## BCJR 译码算法和 Turbo 码

[卷积码的 BCJR 译码算法 (一)](/chinese_version/channel_coding/BCJR_Turbo/BCJR_Decoding_Algorithm_for_Convolutional_Codes)

[卷积码的 BCJR 译码算法 (二)--计算 $$\gamma$$](/chinese_version/channel_coding/BCJR_Turbo/BCJR_Decoding_Algorithm_for_Convolutional_Codes_2)

[卷积码的 BCJR 译码算法 (三)--计算 $$\alpha$$](/chinese_version/channel_coding/BCJR_Turbo/BCJR_Decoding_Algorithm_for_Convolutional_Codes_3)

[卷积码的 BCJR 译码算法 (四)--计算 $$\beta$$](/chinese_version/channel_coding/BCJR_Turbo/BCJR_Decoding_Algorithm_for_Convolutional_Codes_4_5)

[BCJR应用-ISI信道均衡](/chinese_version/channel_coding/BCJR_Turbo/BCJR_ISI_channel_equalization)

[Turbo 译码浅析](/chinese_version/channel_coding/BCJR_Turbo/BCJR_Turbo_decoding)

# 5G NR 初步

[Access](/chinese_version/5G_NR_Preliminary/access)

[PSS 检测的数学推导](/chinese_version/5G_NR_Preliminary/pss_detection)

[与 PSS 检测相关的几个数字信号处理的知识](/chinese_version/5G_NR_Preliminary/dsp_basics_for_pss_detection)

# 5G NR 入门介绍

[DMRS 时频域资源分配](/chinese_version/Introduction_5G_NR/dmrs_resouce_allocation.md)

## 时频域网格Grid

[OFDM介绍](/chinese_version/Introduction_5G_NR/Grid/OFDM_Introduction)

# 5G NR 协议解读

## 随机接入 RACH

[zadoff 码的超级快速的傅立叶变换](/chinese_version/5GNR/PRACH/SuperFastFourierTransformOfTheZadoffCode)

## CSI-REPORT

[NR type I/II Codebook](/chinese_version/5GNR/CSI-Report/NR_codebook_typeI_II)

[NR codebook typeII-回传向量](/chinese_version/5GNR/CSI-Report/NR_codebook_Type_II_coefficients)

[Enhanced Type II Codebook 思想简介](/chinese_version/5GNR/CSI-Report/Enhanced_TypeII_Codebook_idea_introduction)

[type I 天线端口大于 16 的情况](/chinese_version/5GNR/CSI-Report/NR_codebook_typeI_port_greater_16)

[CIS-RS 的生成](/chinese_version/5GNR/CSI-Report/NR_csi_rs_generation)

## PDCCH

[频域资源映射](/chinese_version/5GNR/PDCCH/nr_pdcch_freq_resource_mapping)

## 信道编码

[5G 协议中如何计算 Parity Check 比特](/chinese_version/5GNR/ChannelCoding/NR_how_to_calculate_parity_check_bits)

[Polar Code 的 puncture 和 shortening](/chinese_version/5GNR/ChannelCoding/NR_puncture_and_shortening)

## PDSCH

[PDSCH编码过程](/chinese_version/5GNR/Pdsch/NR_pdsch_encoding)

## SRS 

[SRS(Sounding Reference Signal) hopping](/chinese_version/5GNR/SRS/NR_SRS_hopping)

# MIMO

[MIMO 初步](/chinese_version/MIMO_pre/MIMO_introduction)

[MIMO波束成形浅析](/chinese_version/MIMO/BeamformingIntro/BeamForming_introduction)

[.AoA入射角/到达角估计算法](/chinese_version/MIMO/AoA_angle_of_arrival.html)

[MIMO 线性检测/均衡](/chinese_version/MIMO/MIMO_Linear_equalization)

[MIMO 非线性检测](/chinese_version/MIMO/MIMO_Non_Linear_equalization)

[MIMO 信道容量的数学分析](/chinese_version/MIMO/mimo_channel_capacity_analysis)

[MIMO 预编码](/chinese_version/MIMO/MIMO_precoder)

## MUSIC 算法

[.MUSIC(Multiple Signal Classification)算法](/chinese_version/MIMO/MUSIC/MUSIC_Multiple_Signal_Classification_algorithm)

[.root MUSIC 算法](/chinese_version/MIMO/MUSIC/root_MUSIC_algorithm)

[.空域平滑 MUSIC 算法](/chinese_version/MIMO/MUSIC/spatial_smoothing_music)
# 神经网络与通信
[一个简单的例子](/chinese_version/neural_network_and_comm/nn_an_simple_example)

# GPU 

[.GPU编程初步](/chinese_version/GPU/gpu_introduction_1)

# tools
[CSI-RS CDM 演示（Row 18）](/tools/csi_rs_row18_occ_animation_en_zh.html?lang=zh)  [视频](/animation_with_audio/Chinese/csi_rs_row18_oc_animation_zh_voice.html)

[CSI-RS CDM8 OCC/XOR 比特生成演示（Row 18）](/tools/csi-rs-cdm8-oc-row18-xor-operator-generating.html?lang=zh)

# 神经元网络
[注意力机制的计算过程（图文）](/chinese_version/neural_network_and_comm/attention/attentionCalculationStepByStep)  [视频:注意力机制的计算过程](/animation_with_audio/Chinese/attention_calculation_zh_voice.html)

[Encoder-Decoder 的计算过程（图文）](/chinese_version/neuralNetwork_AI/encoder_decoder/encoder_decoder)  [视频:Encoder-Decoder 演示](/animation_with_audio/Chinese/attention/Attention_Encoder_Decoder.html)

这是 B 站博主 "乐吧的数学" 的官方网页。视频对应的文章都将发表在这里。已经在 B 站和 知乎上发表的文章，将逐步归集到这个网站中。
